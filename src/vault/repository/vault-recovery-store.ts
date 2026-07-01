import { VaultPath } from "../model/vault-path";
import { createContentHash } from "../model/file-version";
import type { CommitFileChange, CommitResult, VaultRepository } from "./vault-repository-types";
import type { JournalEntry } from "./vault-journal";
import type { VaultJournalRecoveryState } from "./vault-recovery-errors";

export const VAULT_RECOVERY_JOURNAL_PATH = ".actcanvas/recovery/pending-journal.json";

export interface PersistentJournalRecord {
  capturedAt: string;
  entries: JournalEntry[];
  pendingChanges: Array<{
    op?: CommitFileChange["op"];
    path: string;
    moveFrom?: string;
    expectedHash?: string;
    content?: string;
    delete?: boolean;
  }>;
}

function serializeChanges(changes: CommitFileChange[]): PersistentJournalRecord["pendingChanges"] {
  return changes.map((change) => ({
    op: change.op,
    path: change.path.toString(),
    moveFrom: change.moveFrom?.toString(),
    expectedHash: change.expectedHash,
    content: change.content,
    delete: change.delete
  }));
}

function deserializeChanges(record: PersistentJournalRecord["pendingChanges"]): CommitFileChange[] {
  return record.map((change) => ({
    op: change.op,
    path: VaultPath.fromString(change.path),
    moveFrom: change.moveFrom ? VaultPath.fromString(change.moveFrom) : undefined,
    expectedHash: change.expectedHash,
    content: change.content,
    delete: change.delete
  }));
}

export async function persistVaultJournal(
  repository: VaultRepository,
  entries: JournalEntry[],
  changes: CommitFileChange[]
): Promise<void> {
  if (!repository.writeRecoveryFile) return;
  const payload: PersistentJournalRecord = {
    capturedAt: new Date().toISOString(),
    entries,
    pendingChanges: serializeChanges(changes)
  };
  await repository.writeRecoveryFile(VAULT_RECOVERY_JOURNAL_PATH, JSON.stringify(payload, null, 2));
}

export async function readPersistedVaultJournal(repository: VaultRepository): Promise<PersistentJournalRecord | null> {
  if (!repository.readRecoveryFile) return null;
  const raw = await repository.readRecoveryFile(VAULT_RECOVERY_JOURNAL_PATH);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PersistentJournalRecord;
  } catch {
    return null;
  }
}

export async function clearPersistedVaultJournal(repository: VaultRepository): Promise<void> {
  if (!repository.clearRecoveryFile) return;
  await repository.clearRecoveryFile(VAULT_RECOVERY_JOURNAL_PATH);
}

export async function verifyJournalRestored(
  repository: VaultRepository,
  entries: JournalEntry[]
): Promise<boolean> {
  for (const entry of entries) {
    const read = await repository.read(VaultPath.fromString(entry.path));
    if (entry.previousContent === null) {
      if (read.file) return false;
      continue;
    }
    if (!read.file) return false;
    if (createContentHash(read.file.content) !== createContentHash(entry.previousContent)) return false;
  }
  return true;
}

async function rollbackJournalEntry(
  repository: VaultRepository,
  entry: JournalEntry
): Promise<CommitResult> {
  if (entry.previousContent === null) {
    const existing = await repository.read(VaultPath.fromString(entry.path));
    if (!existing.file) {
      return { ok: true, conflicts: [], written: [] };
    }
    return repository.commit([{ op: "delete", path: VaultPath.fromString(entry.path), delete: true }]);
  }
  return repository.commit([
    { op: "update", path: VaultPath.fromString(entry.path), content: entry.previousContent }
  ]);
}

export async function recoverPersistedVaultJournal(
  repository: VaultRepository
): Promise<VaultJournalRecoveryState> {
  const record = await readPersistedVaultJournal(repository);
  if (!record?.entries.length) return "none";

  for (const entry of [...record.entries].reverse()) {
    const result = await rollbackJournalEntry(repository, entry);
    if (!result.ok || result.conflicts.length) {
      return "failed";
    }
  }

  const verified = await verifyJournalRestored(repository, record.entries);
  if (!verified) return "failed";

  await clearPersistedVaultJournal(repository);
  return "recovered";
}

export function deserializeJournalChanges(record: PersistentJournalRecord): CommitFileChange[] {
  return deserializeChanges(record.pendingChanges);
}

export async function verifyCommitWritten(
  repository: VaultRepository,
  changes: CommitFileChange[]
): Promise<boolean> {
  for (const change of changes) {
    if (change.delete || change.op === "delete") {
      const read = await repository.read(change.path);
      if (read.file) return false;
      continue;
    }
    if (change.content === undefined) continue;
    const read = await repository.read(change.path);
    if (!read.file) return false;
    if (createContentHash(read.file.content) !== createContentHash(change.content)) return false;
  }
  return true;
}
