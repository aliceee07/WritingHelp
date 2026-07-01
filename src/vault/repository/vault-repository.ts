import { VaultPath } from "../model/vault-path";
import type { VersionedTextFile } from "../model/versioned-text-file";
import type { VaultEntry } from "../model/vault-entry";
import type { VaultFileSet } from "../model/entity-types";
import { createContentHash } from "../model/file-version";
import { parseVaultFileSet, semanticModelToWorkspaceDocument } from "../import/vault-to-model";
import { exportWorkspaceToVault } from "../export/workspace-to-vault";
import type { WorkspaceDocument } from "../../domain/types";
import type {
  CommitFileChange,
  CommitResult,
  VaultReadResult,
  VaultRepository,
  VaultSnapshot,
  VaultWatchEvent
} from "./vault-repository-types";

export type {
  VaultSnapshot,
  VaultReadResult,
  CommitFileChange,
  CommitResult,
  VaultRepository,
  VaultWatchEvent
} from "./vault-repository-types";

function versionedFile(path: VaultPath, content: string): VersionedTextFile {
  return {
    path,
    content,
    encoding: "utf-8",
    version: { hash: createContentHash(content), updatedAt: new Date().toISOString() },
    lineEnding: content.includes("\r\n") ? "crlf" : "lf"
  };
}

function snapshotFromFiles(files: Map<string, VersionedTextFile>): VaultSnapshot {
  const entries: VaultEntry[] = [...files.values()].map((file) => ({
    path: file.path,
    isDirectory: false,
    version: file.version
  }));
  const manifest =
    files.get("ActCanvas.md") ??
    versionedFile(VaultPath.fromString("ActCanvas.md"), "");
  return {
    fileSet: {
      manifest,
      files: [...files.values()].filter(
        (file) => !file.path.toString().endsWith(".canvas") && file.path.toString() !== "ActCanvas.md"
      ),
      canvasFiles: [...files.values()].filter((file) => file.path.toString().endsWith(".canvas"))
    },
    entries
  };
}

/**
 * Pure in-memory Vault repository for tests and export plans.
 * Does not touch filesystem, DOM, or IndexedDB.
 */
export class InMemoryVaultRepository implements VaultRepository {
  readonly kind = "memory" as const;
  private files = new Map<string, VersionedTextFile>();
  private listeners = new Set<(event: VaultWatchEvent) => void>();

  static fromFileSet(fileSet: VaultFileSet): InMemoryVaultRepository {
    const repo = new InMemoryVaultRepository();
    repo.files.set(fileSet.manifest.path.toString(), fileSet.manifest);
    for (const file of fileSet.files) repo.files.set(file.path.toString(), file);
    for (const file of fileSet.canvasFiles) repo.files.set(file.path.toString(), file);
    return repo;
  }

  replaceFileSet(fileSet: VaultFileSet): void {
    this.files.clear();
    this.files.set(fileSet.manifest.path.toString(), fileSet.manifest);
    for (const file of fileSet.files) this.files.set(file.path.toString(), file);
    for (const file of fileSet.canvasFiles) this.files.set(file.path.toString(), file);
  }

  async open(): Promise<VaultSnapshot> {
    return snapshotFromFiles(this.files);
  }

  async read(path: VaultPath): Promise<VaultReadResult> {
    return { file: this.files.get(path.toString()) ?? null };
  }

  async list(_path: VaultPath): Promise<VaultEntry[]> {
    return (await this.open()).entries;
  }

  async commit(changes: CommitFileChange[]): Promise<CommitResult> {
    const conflicts: Array<{ path: string; reason: string }> = [];
    const written: string[] = [];
    for (const change of changes) {
      const key = change.path.toString();
      const existing = this.files.get(key);
      if (change.expectedHash !== undefined) {
        if (!existing) {
          conflicts.push({ path: key, reason: "版本 hash 不匹配：文件缺失" });
          continue;
        }
        if (existing.version.hash !== change.expectedHash) {
          conflicts.push({ path: key, reason: "版本 hash 不匹配" });
          continue;
        }
      }
      if (change.delete || change.op === "delete") {
        this.files.delete(key);
        written.push(key);
        this.emit({ type: "delete", path: key });
        continue;
      }
      if (change.moveFrom) {
        this.files.delete(change.moveFrom.toString());
      }
      if (change.content === undefined) continue;
      const file = versionedFile(change.path, change.content);
      this.files.set(key, file);
      written.push(key);
      this.emit({ type: "change", paths: [key] });
    }
    return { ok: conflicts.length === 0, conflicts, written };
  }

  watch(listener: (event: VaultWatchEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Test helper: simulate external file rename while preserving entity ID in content. */
  simulateRename(from: string, to: string, entityId?: string): void {
    const existing = this.files.get(from);
    if (!existing) return;
    this.files.delete(from);
    const renamed = versionedFile(VaultPath.fromString(to), existing.content);
    this.files.set(to, renamed);
    this.emit({ type: "rename", from, to, entityId });
  }

  private emit(event: VaultWatchEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}

export function roundTripWorkspaceDocument(document: WorkspaceDocument): WorkspaceDocument {
  const exported = exportWorkspaceToVault(document);
  const parsed = parseVaultFileSet(exported.fileSet);
  if (parsed.errors.length) {
    throw new Error(parsed.errors.map((item) => `${item.path}: ${item.message}`).join("\n"));
  }
  return semanticModelToWorkspaceDocument(parsed.model);
}
