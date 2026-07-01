import { VaultPath } from "../../vault/model/vault-path";
import { createContentHash } from "../../vault/model/file-version";
import type { VersionedTextFile } from "../../vault/model/versioned-text-file";
import type { VaultEntry } from "../../vault/model/vault-entry";
import type {
  CommitFileChange,
  CommitResult,
  VaultReadResult,
  VaultRepository,
  VaultSnapshot,
  VaultWatchEvent
} from "../../vault/repository/vault-repository-types";
import {
  detectVaultWatchEvents,
  snapshotFromFiles as watcherSnapshotFromFiles,
  type VaultWatcherSnapshot
} from "../../vault/sync/vault-watcher";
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

function versionedFile(path: VaultPath, content: string): VersionedTextFile {
  return {
    path,
    content,
    encoding: "utf-8",
    version: { hash: createContentHash(content), updatedAt: new Date().toISOString() },
    lineEnding: content.includes("\r\n") ? "crlf" : "lf"
  };
}

async function readDirectoryRecursive(
  handle: FileSystemDirectoryHandle,
  prefix = ""
): Promise<Map<string, VersionedTextFile>> {
  const files = new Map<string, VersionedTextFile>();
  const directory = handle as FileSystemDirectoryHandle & {
    values(): AsyncIterableIterator<FileSystemHandle>;
  };
  for await (const entry of directory.values()) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === "directory") {
      const nested = await readDirectoryRecursive(entry as FileSystemDirectoryHandle, relativePath);
      for (const [path, file] of nested) files.set(path, file);
      continue;
    }
    const fileHandle = entry as FileSystemFileHandle;
    const blob = await (await fileHandle.getFile()).text();
    files.set(relativePath, versionedFile(VaultPath.fromString(relativePath), blob));
  }
  return files;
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

function buildVaultSnapshot(
  files: Map<string, VersionedTextFile>,
  entityPathIndexInput: Record<string, string>
): VaultSnapshot {
  const pathsOnDisk = new Set(files.keys());
  const entries: VaultEntry[] = [...files.values()].map((file) => ({
    path: file.path,
    isDirectory: false,
    version: file.version
  }));
  const manifest = files.get("ActCanvas.md") ?? versionedFile(VaultPath.fromString("ActCanvas.md"), "");
  const withoutManifest = [...files.values()].filter((file) => file.path.toString() !== "ActCanvas.md");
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
      entityPathIndex,
      entityPathOwnershipErrors: entityPathOwnershipErrors.length ? entityPathOwnershipErrors : undefined
    },
    entries,
    pathsOnDisk
  };
}

export class BrowserVaultRepository implements VaultRepository {
  readonly kind = "browser-fs" as const;
  private listeners = new Set<(event: VaultWatchEvent) => void>();
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private watcherSnapshot: VaultWatcherSnapshot = watcherSnapshotFromFiles([]);

  constructor(private rootHandle: FileSystemDirectoryHandle) {}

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
    const files = await readDirectoryRecursive(this.rootHandle);
    const entityPathIndex = await readPersistedEntityPathIndex(this);
    return buildVaultSnapshot(files, entityPathIndex);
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
      const content = await (await fileHandle.getFile()).text();
      return { file: versionedFile(path, content) };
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
      }, 1500);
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
    } catch {
      // already cleared
    }
  }

  async recoverPendingJournal(): Promise<VaultJournalRecoveryState> {
    return recoverPersistedVaultJournal(this);
  }

  private emit(event: VaultWatchEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  private async refreshWatcherSnapshot(): Promise<void> {
    const snapshot = await this.open();
    const all = [
      snapshot.fileSet.manifest,
      ...snapshot.fileSet.files,
      ...snapshot.fileSet.canvasFiles,
      ...(snapshot.fileSet.preservedFiles ?? [])
    ];
    this.watcherSnapshot = watcherSnapshotFromFiles(all);
  }

  private async pollExternalChanges(): Promise<void> {
    const snapshot = await this.open();
    const all = [
      snapshot.fileSet.manifest,
      ...snapshot.fileSet.files,
      ...snapshot.fileSet.canvasFiles,
      ...(snapshot.fileSet.preservedFiles ?? [])
    ];
    const current = watcherSnapshotFromFiles(all);
    const events = detectVaultWatchEvents(this.watcherSnapshot, current);
    for (const event of events) this.emit(event);
    if (events.length) this.watcherSnapshot = current;
  }
}

export async function loadVaultFromDirectoryHandle(
  handle: FileSystemDirectoryHandle
): Promise<BrowserVaultRepository> {
  if ((handle as FileSystemDirectoryHandle & { requestPermission?: (d: { mode: string }) => Promise<PermissionState> }).requestPermission) {
    const permission = await (
      handle as FileSystemDirectoryHandle & { requestPermission: (d: { mode: string }) => Promise<PermissionState> }
    ).requestPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      throw new Error("未获得 Vault 目录读写权限");
    }
  }
  const repo = new BrowserVaultRepository(handle);
  await repo.acknowledgeWatcher();
  return repo;
}
