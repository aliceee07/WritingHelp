import { VaultPath } from "../../vault/model/vault-path";
import { createContentHash } from "../../vault/model/file-version";
import type { VersionedTextFile } from "../../vault/model/versioned-text-file";
import type { VaultEntry } from "../../vault/model/vault-entry";
import type { VaultFileSet } from "../../vault/model/entity-types";
import type {
  CommitFileChange,
  CommitResult,
  VaultReadResult,
  VaultRepository,
  VaultSnapshot,
  VaultWatchEvent
} from "../../vault/repository/vault-repository-types";
import { detectVaultWatchEvents, snapshotFromFiles } from "../../vault/sync/vault-watcher";
import {
  ownershipErrorsFromUnresolved,
  readPersistedEntityPathIndex,
  reconcileEntityPathIndex,
  resolvedEntityPathIndexForPartition
} from "../../vault/export/vault-entity-index";
import { partitionVaultFiles } from "../../vault/export/vault-merge";
import { isPreservedVaultPath } from "../../vault/export/vault-managed-paths";
import {
  persistVaultJournal,
  readPersistedVaultJournal,
  recoverPersistedVaultJournal,
  VAULT_RECOVERY_JOURNAL_PATH
} from "../../vault/repository/vault-recovery-store";
import type { VaultJournalRecoveryState } from "../../vault/repository/vault-recovery-errors";
import type { JournalEntry } from "../../vault/repository/vault-journal";

function versionedFile(path: VaultPath, content: string): VersionedTextFile {
  return {
    path,
    content,
    encoding: "utf-8",
    version: { hash: createContentHash(content), updatedAt: new Date().toISOString() },
    lineEnding: content.includes("\r\n") ? "crlf" : "lf"
  };
}

function snapshotFromMap(
  files: Map<string, VersionedTextFile>,
  entityPathIndexInput: Record<string, string> = {}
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

/**
 * Deterministic in-memory filesystem for tests. Must NOT be used as production authority.
 */
export class FakeFilesystemVaultRepository implements VaultRepository {
  readonly kind = "fake-fs" as const;
  private files = new Map<string, VersionedTextFile>();
  private listeners = new Set<(event: VaultWatchEvent) => void>();
  private watcherSnapshot = snapshotFromFiles([]);
  /** Test hook: throw after N successful writes in a single commit. */
  failAfterWrites: number | null = null;

  constructor() {
    this.ensureDefaultManifest();
  }

  private ensureDefaultManifest(): void {
    const manifestPath = "ActCanvas.md";
    if (!this.files.has(manifestPath)) {
      this.files.set(manifestPath, versionedFile(VaultPath.fromString(manifestPath), ""));
    }
  }

  static fromFileSet(fileSet: VaultFileSet): FakeFilesystemVaultRepository {
    const repo = new FakeFilesystemVaultRepository();
    repo.loadFileSet(fileSet);
    return repo;
  }

  loadFileSet(fileSet: VaultFileSet): void {
    this.files.clear();
    const all = [
      fileSet.manifest,
      ...fileSet.files,
      ...fileSet.canvasFiles,
      ...(fileSet.preservedFiles ?? [])
    ];
    for (const file of all) this.files.set(file.path.toString(), file);
    this.watcherSnapshot = snapshotFromFiles(this.managedAndPreservedFiles());
  }

  static reopenFromMap(files: Map<string, VersionedTextFile>): FakeFilesystemVaultRepository {
    const repo = new FakeFilesystemVaultRepository();
    repo.files = new Map(files);
    repo.watcherSnapshot = snapshotFromFiles(repo.managedAndPreservedFiles());
    return repo;
  }

  getFileBytes(path: string): string | null {
    return this.files.get(path)?.content ?? null;
  }

  private managedAndPreservedFiles(): VersionedTextFile[] {
    return [...this.files.values()];
  }

  async open(): Promise<VaultSnapshot> {
    this.ensureDefaultManifest();
    const entityPathIndex = await readPersistedEntityPathIndex(this);
    return snapshotFromMap(this.files, entityPathIndex);
  }

  async read(path: VaultPath): Promise<VaultReadResult> {
    return { file: this.files.get(path.toString()) ?? null };
  }

  async list(_path: VaultPath): Promise<VaultEntry[]> {
    return (await this.open()).entries;
  }

  async writeRecoveryFile(relativePath: string, content: string): Promise<void> {
    this.files.set(relativePath, versionedFile(VaultPath.fromString(relativePath), content));
  }

  async readRecoveryFile(relativePath: string): Promise<string | null> {
    return this.files.get(relativePath)?.content ?? null;
  }

  async clearRecoveryFile(relativePath: string): Promise<void> {
    this.files.delete(relativePath);
  }

  async recoverPendingJournal(): Promise<VaultJournalRecoveryState> {
    return recoverPersistedVaultJournal(this);
  }

  async commit(changes: CommitFileChange[]): Promise<CommitResult> {
    const conflicts: Array<{ path: string; reason: string }> = [];
    const written: string[] = [];
    let writeCount = 0;
    const journalEntries: JournalEntry[] = [];

    for (const change of changes) {
      const key = change.path.toString();
      if (isPreservedVaultPath(key)) {
        conflicts.push({ path: key, reason: "禁止修改保留文件" });
        continue;
      }
      const existing = this.files.get(key);
      if (change.expectedHash !== undefined) {
        const hashSource = change.moveFrom ? this.files.get(change.moveFrom.toString()) : existing;
        if (!hashSource) {
          if (change.op === "update" && change.content !== undefined && key === "ActCanvas.md") {
            // Empty vault placeholder manifest may exist only in snapshot metadata.
          } else {
            conflicts.push({ path: key, reason: "版本 hash 不匹配：文件缺失" });
            continue;
          }
        } else if (hashSource.version.hash !== change.expectedHash) {
          conflicts.push({ path: key, reason: "版本 hash 不匹配" });
          continue;
        }
      }

      journalEntries.push({ path: key, previousContent: existing?.content ?? null });
      if (change.moveFrom) {
        journalEntries.push({
          path: change.moveFrom.toString(),
          previousContent: this.files.get(change.moveFrom.toString())?.content ?? null
        });
        this.files.delete(change.moveFrom.toString());
      }

      if (change.delete || change.op === "delete") {
        this.files.delete(key);
        written.push(key);
        writeCount += 1;
        if (this.failAfterWrites !== null && writeCount >= this.failAfterWrites) {
          await persistVaultJournal(this, journalEntries, changes);
          throw new Error(`模拟写入失败：第 ${writeCount} 个文件后中断`);
        }
        continue;
      }
      if (change.content === undefined) continue;
      const file = versionedFile(change.path, change.content);
      this.files.set(key, file);
      written.push(key);
      writeCount += 1;
      if (this.failAfterWrites !== null && writeCount >= this.failAfterWrites) {
        await persistVaultJournal(this, journalEntries, changes);
        throw new Error(`模拟写入失败：第 ${writeCount} 个文件后中断`);
      }
    }
    this.emitWatchEvents();
    return { ok: conflicts.length === 0, conflicts, written };
  }

  watch(listener: (event: VaultWatchEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  externalWrite(path: string, content: string, options: { silent?: boolean } = {}): void {
    this.files.set(path, versionedFile(VaultPath.fromString(path), content));
    if (!options.silent) this.emitWatchEvents();
  }

  externalDelete(path: string): void {
    this.files.delete(path);
    this.emitWatchEvents();
  }

  externalRename(from: string, to: string): void {
    const existing = this.files.get(from);
    if (!existing) return;
    this.files.delete(from);
    this.files.set(to, versionedFile(VaultPath.fromString(to), existing.content));
    this.emitWatchEvents();
  }

  acknowledgeWatcher(): void {
    this.watcherSnapshot = snapshotFromFiles(this.managedAndPreservedFiles());
  }

  hasRecoveryJournal(): boolean {
    return Boolean(this.files.get(VAULT_RECOVERY_JOURNAL_PATH));
  }

  private emitWatchEvents(): void {
    const current = snapshotFromFiles(this.managedAndPreservedFiles());
    const events = detectVaultWatchEvents(this.watcherSnapshot, current);
    for (const event of events) for (const listener of this.listeners) listener(event);
    this.watcherSnapshot = current;
  }
}

export async function reopenFakeRepoAfterCrash(
  files: Map<string, VersionedTextFile>
): Promise<FakeFilesystemVaultRepository> {
  const repo = FakeFilesystemVaultRepository.reopenFromMap(files);
  await recoverPersistedVaultJournal(repo);
  return repo;
}
