import type { VaultPath } from "../model/vault-path";
import type { VersionedTextFile } from "../model/versioned-text-file";
import type { VaultEntry } from "../model/vault-entry";
import type { VaultFileSet } from "../model/entity-types";
import type { VaultJournalRecoveryState } from "./vault-recovery-errors";

export interface VaultSnapshot {
  fileSet: VaultFileSet;
  entries: VaultEntry[];
  /** Relative paths that exist on the backing store (excludes synthetic placeholders). */
  pathsOnDisk?: Set<string>;
}

export interface VaultReadResult {
  file: VersionedTextFile | null;
}

export interface CommitFileChange {
  op?: "create" | "update" | "move" | "delete";
  path: VaultPath;
  moveFrom?: VaultPath;
  expectedHash?: string;
  content?: string;
  delete?: boolean;
}

export interface CommitResult {
  ok: boolean;
  conflicts: Array<{ path: string; reason: string }>;
  written: string[];
}

export type VaultWatchEvent =
  | { type: "change"; paths: string[] }
  | { type: "rename"; from: string; to: string; entityId?: string }
  | { type: "delete"; path: string; entityId?: string };

export interface VaultRepository {
  readonly kind: "memory" | "browser-fs" | "fake-fs" | "bundle";
  open(): Promise<VaultSnapshot>;
  read(path: VaultPath): Promise<VaultReadResult>;
  list(path: VaultPath): Promise<VaultEntry[]>;
  commit(changes: CommitFileChange[]): Promise<CommitResult>;
  watch?(listener: (event: VaultWatchEvent) => void): () => void;
  writeRecoveryFile?(relativePath: string, content: string): Promise<void>;
  readRecoveryFile?(relativePath: string): Promise<string | null>;
  clearRecoveryFile?(relativePath: string): Promise<void>;
  recoverPendingJournal?(): Promise<VaultJournalRecoveryState>;
}
