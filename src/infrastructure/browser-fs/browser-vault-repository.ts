import { VaultPath } from "../../vault/model/vault-path";
import type { VersionedTextFile } from "../../vault/model/versioned-text-file";
import type { VaultOpaqueFile } from "../../vault/model/vault-opaque-file";
import type { VaultEntry } from "../../vault/model/vault-entry";
import type {
  CommitFileChange,
  CommitResult,
  VaultReadResult,
  VaultRepository,
  VaultSnapshot,
  VaultWatchEvent
} from "../../vault/repository/vault-repository-types";
import { snapshotFromFiles as watcherSnapshotFromFiles } from "../../vault/sync/vault-watcher";
import {
  ownershipErrorsFromUnresolved,
  readPersistedEntityPathIndex,
  reconcileEntityPathIndex,
  resolvedEntityPathIndexForPartition
} from "../../vault/export/vault-entity-index";
import { partitionVaultFiles } from "../../vault/export/vault-merge";
import { isPreservedVaultPath } from "../../vault/export/vault-managed-paths";
import { recoverPersistedVaultJournal } from "../../vault/repository/vault-recovery-store";
import type { VaultJournalRecoveryState } from "../../vault/repository/vault-recovery-errors";
import {
  detectManagedWatchEvents,
  emptyBrowserVaultWatcherCache,
  incrementalVaultScan,
  type BrowserVaultWatcherCache
} from "./browser-vault-watcher";
import { requestVaultDirectoryPermission } from "./vault-directory-permission";
import {
  classifyVaultFileKind,
  versionedTextFileFromContent
} from "./vault-file-inventory";

function buildVaultSnapshot(
  textByPath: Map<string, VersionedTextFile>,
  opaqueFiles: VaultOpaqueFile[],
  entityPathIndexInput: Record<string, string>
): VaultSnapshot {
  const pathsOnDisk = new Set([...textByPath.keys(), ...opaqueFiles.map((file) => file.path.toString())]);
  const textFiles = [...textByPath.values()];
  const entries: VaultEntry[] = [
    ...textFiles.map((file) => ({
      path: file.path,
      isDirectory: false,
      version: file.version
    })),
    ...opaqueFiles.map((file) => ({
      path: file.path,
      isDirectory: false,
      version: file.version
    }))
  ];
  const manifest = textByPath.get("ActCanvas.md") ?? versionedTextFileFromContent("ActCanvas.md", "");
  const withoutManifest = textFiles.filter((file) => file.path.toString() !== "ActCanvas.md");
  const { index: entityPathIndex, knownManagedPaths, unresolved } = reconcileEntityPathIndex(
    [manifest, ...withoutManifest],
    entityPathIndexInput
  );
  const entityPathOwnershipErrors = ownershipErrorsFromUnresolved(unresolved);
  const partitionIndex = resolvedEntityPathIndexForPartition(entityPathIndex, unresolved);
  const { managed, preserved } = partitionVaultFiles(withoutManifest, {
    knownManagedPaths,
    entityPathIndex: partitionIndex
  });
  return {
    fileSet: {
      manifest,
      files: managed.filter((file) => !file.path.toString().endsWith(".canvas")),
      canvasFiles: managed.filter((file) => file.path.toString().endsWith(".canvas")),
      preservedFiles: preserved,
      opaqueFiles: opaqueFiles.length ? opaqueFiles : undefined,
      entityPathIndex,
      entityPathOwnershipErrors: entityPathOwnershipErrors.length ? entityPathOwnershipErrors : undefined
    },
    entries,
    pathsOnDisk
  };
}

export interface BrowserVaultRepositoryOptions {
  pollIntervalMs?: number;
}

export class BrowserVaultRepository implements VaultRepository {
  readonly kind = "browser-fs" as const;
  private listeners = new Set<(event: VaultWatchEvent) => void>();
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private pollIntervalMs: number;
  private cache: BrowserVaultWatcherCache = emptyBrowserVaultWatcherCache();
  private textReadLog: string[] = [];
  private lastEntityPathIndex: Record<string, string> = {};

  constructor(
    private rootHandle: FileSystemDirectoryHandle,
    options: BrowserVaultRepositoryOptions = {}
  ) {
    this.pollIntervalMs = options.pollIntervalMs ?? 1500;
  }

  static async pickDirectory(): Promise<BrowserVaultRepository> {
    const picker = (window as Window & {
      showDirectoryPicker?: (options?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker;
    if (!picker) throw new Error("当前环境不支持目录选择");
    const handle = await picker({ mode: "readwrite" });
    return new BrowserVaultRepository(handle);
  }

  getDirectoryName(): string {
    return this.rootHandle.name;
  }

  getRootHandle(): FileSystemDirectoryHandle {
    return this.rootHandle;
  }

  async open(): Promise<VaultSnapshot> {
    const scanned = await incrementalVaultScan(this.rootHandle, this.cache, {
      textReadLog: this.textReadLog
    });
    this.cache = {
      inventory: scanned.inventory,
      textByPath: scanned.textByPath,
      watcherSnapshot: this.cache.watcherSnapshot
    };
    const entityPathIndex = await readPersistedEntityPathIndex(this);
    this.lastEntityPathIndex = entityPathIndex;
    return buildVaultSnapshot(scanned.textByPath, scanned.opaqueFiles, entityPathIndex);
  }

  async read(path: VaultPath): Promise<VaultReadResult> {
    const key = path.toString();
    try {
      const segments = key.split("/");
      const fileName = segments.pop();
      if (!fileName) return { file: null };
      let current = this.rootHandle;
      for (const segment of segments) {
        current = await current.getDirectoryHandle(segment);
      }
      const fileHandle = await current.getFileHandle(fileName);
      const diskFile = await fileHandle.getFile();
      const mediaType = diskFile.type;
      if (classifyVaultFileKind(key, mediaType) === "opaque") {
        return { file: null };
      }
      this.textReadLog.push(key);
      const content = await diskFile.text();
      const file = versionedTextFileFromContent(key, content);
      this.cache.textByPath.set(key, file);
      this.cache.inventory.set(key, {
        path: key,
        byteLength: diskFile.size,
        lastModified: diskFile.lastModified,
        mediaType,
        kind: "text-candidate"
      });
      return { file };
    } catch {
      return { file: null };
    }
  }

  async list(_path: VaultPath): Promise<VaultEntry[]> {
    return (await this.open()).entries;
  }

  async commit(changes: CommitFileChange[]): Promise<CommitResult> {
    const conflicts: Array<{ path: string; reason: string }> = [];

    for (const change of changes) {
      const key = change.path.toString();
      if (isPreservedVaultPath(key)) {
        conflicts.push({ path: key, reason: "禁止修改保留文件" });
        continue;
      }
      if (classifyVaultFileKind(key, this.cache.inventory.get(key)?.mediaType ?? "") === "opaque") {
        conflicts.push({ path: key, reason: "禁止修改二进制附件" });
        continue;
      }
      const hashPath = change.moveFrom ?? change.path;
      if (change.expectedHash !== undefined) {
        const current = await this.read(hashPath);
        if (!current.file) {
          if (!(change.op === "create")) {
            conflicts.push({ path: hashPath.toString(), reason: "版本 hash 不匹配：文件缺失" });
          }
          continue;
        }
        if (current.file.version.hash !== change.expectedHash) {
          conflicts.push({ path: hashPath.toString(), reason: "版本 hash 不匹配" });
        }
      }
      if (change.op === "create") {
        const existing = await this.read(change.path);
        if (existing.file) {
          conflicts.push({ path: key, reason: "创建冲突：目标路径已存在" });
        }
      }
    }

    if (conflicts.length) {
      return { ok: false, conflicts, written: [] };
    }

    const written: string[] = [];
    for (const change of changes) {
      const key = change.path.toString();
      if (change.delete || change.op === "delete") {
        try {
          const segments = key.split("/");
          const fileName = segments.pop();
          if (!fileName) continue;
          let current = this.rootHandle;
          for (const segment of segments) current = await current.getDirectoryHandle(segment);
          await current.removeEntry(fileName);
          this.cache.textByPath.delete(key);
          this.cache.inventory.delete(key);
          written.push(key);
        } catch {
          return {
            ok: false,
            conflicts: [{ path: key, reason: "无法删除文件" }],
            written: []
          };
        }
        continue;
      }
      if (change.moveFrom) {
        try {
          const fromKey = change.moveFrom.toString();
          const fromSegments = fromKey.split("/");
          const fromName = fromSegments.pop();
          if (fromName) {
            let current = this.rootHandle;
            for (const segment of fromSegments) current = await current.getDirectoryHandle(segment);
            await current.removeEntry(fromName);
          }
          if (this.cache.textByPath.has(fromKey)) {
            this.cache.textByPath.delete(fromKey);
            this.cache.inventory.delete(fromKey);
          }
        } catch {
          return {
            ok: false,
            conflicts: [{ path: key, reason: "无法移动源文件" }],
            written: []
          };
        }
      }
      if (change.content === undefined) continue;
      const segments = key.split("/");
      const fileName = segments.pop();
      if (!fileName) continue;
      const parentPath = segments.join("/");
      const parent = parentPath
        ? await ensureParentDirectory(this.rootHandle, `${parentPath}/${fileName}`)
        : this.rootHandle;
      try {
        const fileHandle = await parent.getFileHandle(fileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(change.content);
        await writable.close();
        this.cache.textByPath.set(key, versionedTextFileFromContent(key, change.content));
        written.push(key);
      } catch {
        return {
          ok: false,
          conflicts: [{ path: key, reason: "写入失败" }],
          written: []
        };
      }
    }
    if (written.length) await this.refreshWatcherSnapshot();
    return { ok: true, conflicts: [], written };
  }

  watch(listener: (event: VaultWatchEvent) => void): () => void {
    this.listeners.add(listener);
    if (this.listeners.size === 1) {
      void this.refreshWatcherSnapshot();
      this.pollTimer = globalThis.setInterval(() => {
        void this.pollExternalChanges();
      }, this.pollIntervalMs);
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.pollTimer) {
        globalThis.clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    };
  }

  acknowledgeWatcher(): void {
    void this.refreshWatcherSnapshot();
  }

  async writeRecoveryFile(relativePath: string, content: string): Promise<void> {
    const segments = relativePath.split("/");
    const fileName = segments.pop();
    if (!fileName) return;
    let current = this.rootHandle;
    for (const segment of segments) {
      current = await current.getDirectoryHandle(segment, { create: true });
    }
    const fileHandle = await current.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
    this.cache.textByPath.set(relativePath, versionedTextFileFromContent(relativePath, content));
  }

  async readRecoveryFile(relativePath: string): Promise<string | null> {
    const read = await this.read(VaultPath.fromString(relativePath));
    return read.file?.content ?? null;
  }

  async clearRecoveryFile(relativePath: string): Promise<void> {
    try {
      const segments = relativePath.split("/");
      const fileName = segments.pop();
      if (!fileName) return;
      let current = this.rootHandle;
      for (const segment of segments) current = await current.getDirectoryHandle(segment);
      await current.removeEntry(fileName);
      this.cache.textByPath.delete(relativePath);
      this.cache.inventory.delete(relativePath);
    } catch {
      // already cleared
    }
  }

  async recoverPendingJournal(): Promise<VaultJournalRecoveryState> {
    return recoverPersistedVaultJournal(this);
  }

  async testPollOnce(): Promise<VaultWatchEvent[]> {
    return this.pollExternalChanges();
  }

  testGetTextReadPaths(): string[] {
    return [...this.textReadLog];
  }

  testResetTextReadLog(): void {
    this.textReadLog = [];
  }

  testSetPollIntervalMs(intervalMs: number): void {
    this.pollIntervalMs = intervalMs;
  }

  private emit(event: VaultWatchEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  private async refreshWatcherSnapshot(): Promise<void> {
    const snapshot = await this.open();
    const managed = [
      snapshot.fileSet.manifest,
      ...snapshot.fileSet.files,
      ...snapshot.fileSet.canvasFiles
    ];
    this.cache.watcherSnapshot = watcherSnapshotFromFiles(managed);
  }

  private async pollExternalChanges(): Promise<VaultWatchEvent[]> {
    const scanned = await incrementalVaultScan(this.rootHandle, this.cache, {
      textReadLog: this.textReadLog
    });
    this.cache.inventory = scanned.inventory;
    this.cache.textByPath = scanned.textByPath;

    const entityPathIndex = this.lastEntityPathIndex;
    const snapshot = buildVaultSnapshot(scanned.textByPath, scanned.opaqueFiles, entityPathIndex);
    const managed = [
      snapshot.fileSet.manifest,
      ...snapshot.fileSet.files,
      ...snapshot.fileSet.canvasFiles
    ];
    const events = detectManagedWatchEvents(this.cache.watcherSnapshot, managed);
    for (const event of events) this.emit(event);
    if (events.length) {
      this.cache.watcherSnapshot = watcherSnapshotFromFiles(managed);
    }
    return events;
  }
}

async function ensureParentDirectory(
  root: FileSystemDirectoryHandle,
  relativePath: string
): Promise<FileSystemDirectoryHandle> {
  const segments = relativePath.split("/").filter(Boolean);
  const fileName = segments.pop();
  if (!fileName) return root;
  let current = root;
  for (const segment of segments) {
    current = await current.getDirectoryHandle(segment, { create: true });
  }
  return current;
}

/** Connect repository after permission is already granted (startup query or post-request). */
export async function connectBrowserVaultRepository(
  handle: FileSystemDirectoryHandle
): Promise<BrowserVaultRepository> {
  const repo = new BrowserVaultRepository(handle);
  await repo.acknowledgeWatcher();
  return repo;
}

/** User-gesture path: request readwrite permission then connect. */
export async function loadVaultFromDirectoryHandle(
  handle: FileSystemDirectoryHandle
): Promise<BrowserVaultRepository> {
  const permission = await requestVaultDirectoryPermission(handle);
  if (permission !== "granted") {
    throw new Error("未获得 Vault 目录读写权限");
  }
  return connectBrowserVaultRepository(handle);
}
