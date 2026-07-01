import { VaultPath } from "../model/vault-path";
import type { CommitResult, VaultRepository } from "./vault-repository-types";
import { isPreservedVaultPath } from "../export/vault-managed-paths";

export interface JournalEntry {
  path: string;
  previousContent: string | null;
}

/**
 * Write-ahead journal for vault commits. Captures pre-commit file contents
 * and supports rollback if any step fails.
 */
export class VaultJournal {
  private entries: JournalEntry[] = [];

  constructor(private readonly repository: VaultRepository) {}

  getEntries(): JournalEntry[] {
    return [...this.entries];
  }

  async capture(paths: string[]): Promise<void> {
    this.entries = [];
    for (const path of paths) {
      if (isPreservedVaultPath(path)) continue;
      const read = await this.repository.read(VaultPath.fromString(path));
      this.entries.push({
        path,
        previousContent: read.file?.content ?? null
      });
    }
  }

  async rollback(): Promise<CommitResult> {
    const written: string[] = [];
    for (const entry of [...this.entries].reverse()) {
      if (isPreservedVaultPath(entry.path)) continue;
      let result: CommitResult;
      if (entry.previousContent === null) {
        const existing = await this.repository.read(VaultPath.fromString(entry.path));
        if (!existing.file) {
          continue;
        }
        result = await this.repository.commit([
          { op: "delete", path: VaultPath.fromString(entry.path), delete: true }
        ]);
      } else {
        result = await this.repository.commit([
          {
            op: "update",
            path: VaultPath.fromString(entry.path),
            content: entry.previousContent
          }
        ]);
      }
      if (!result.ok || result.conflicts.length) {
        return { ok: false, conflicts: result.conflicts, written };
      }
      written.push(...result.written);
    }
    this.entries = [];
    return { ok: true, conflicts: [], written };
  }

  clear(): void {
    this.entries = [];
  }

  hasEntries(): boolean {
    return this.entries.length > 0;
  }
}
