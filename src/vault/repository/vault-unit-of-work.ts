import type { WorkspaceDocument } from "../../domain/types";
import { exportWorkspaceToVault, type WorkspaceExportPlan } from "../export/workspace-to-vault";
import { mergeExportWithSnapshot } from "../export/vault-merge";
import { allManagedPathsFromPlan, validateUniquePaths } from "../export/vault-path-allocator";
import {
  compareWorkspaceSemantics,
  parseVaultFileSet,
  semanticModelToWorkspaceDocument
} from "../import/vault-to-model";
import type { VaultFileSet } from "../model/entity-types";
import { parseVaultEntityFile } from "../codec/parse-vault-file";
import type { CommitFileChange, CommitResult, VaultRepository } from "./vault-repository-types";
import { VaultJournal } from "./vault-journal";
import { fileHashesFromFileSet } from "../sync/external-change";
import { buildVaultChangeSet, preflightCommitChanges, type VaultChangeSetItem } from "../sync/vault-change-set";
import { createConflictState, type VaultConflictState } from "../sync/conflict";
import {
  clearPersistedVaultJournal,
  persistVaultJournal,
  recoverPersistedVaultJournal,
  verifyCommitWritten
} from "./vault-recovery-store";
import { VaultRecoveryFailedError, type VaultJournalRecoveryState } from "./vault-recovery-errors";
import {
  buildEntityPathIndexFromFileSet,
  writePersistedEntityPathIndex
} from "../export/vault-entity-index";

export interface VaultCommitOutcome {
  result: CommitResult;
  conflicts: VaultConflictState | null;
  postWriteIssues: Array<{ path: string; message: string; line?: number }>;
}

export interface ExportWorkspaceVaultOptions {
  vaultId?: string | null;
  previousSnapshot?: VaultFileSet | null;
}

export function buildExportPlan(
  document: WorkspaceDocument,
  options: ExportWorkspaceVaultOptions = {}
): WorkspaceExportPlan {
  const previous = options.previousSnapshot ?? null;
  const vaultId = options.vaultId ?? (previous ? readManifestId(previous) : undefined);
  const exported = exportWorkspaceToVault(document, {
    vaultId: vaultId ?? undefined,
    previousSnapshot: previous
  });
  const merged = mergeExportWithSnapshot(exported.fileSet, previous);
  const pathIssues = validateUniquePaths(allManagedPathsFromPlan(merged));
  if (pathIssues.length) {
    throw new Error(pathIssues.map((item) => item.message).join("；"));
  }
  return { ...exported, fileSet: merged };
}

function readManifestId(fileSet: VaultFileSet): string | undefined {
  const parsed = parseVaultEntityFile(fileSet.manifest.content, fileSet.manifest.path.toString());
  if (parsed.ok && parsed.value?.type === "vault") return parsed.value.id;
  return undefined;
}

export function validateManagedFileSet(fileSet: VaultFileSet): Array<{ path: string; message: string; line?: number }> {
  const issues: Array<{ path: string; message: string; line?: number }> = [];
  for (const file of fileSet.files) {
    if (file.path.toString().endsWith(".canvas")) continue;
    const parsed = parseVaultEntityFile(file.content, file.path.toString());
    if (!parsed.ok) {
      for (const error of parsed.errors) {
        issues.push({ path: file.path.toString(), message: error.message, line: error.location?.line });
      }
    }
  }
  const manifest = parseVaultEntityFile(fileSet.manifest.content, fileSet.manifest.path.toString());
  if (!manifest.ok) {
    for (const error of manifest.errors) {
      issues.push({ path: fileSet.manifest.path.toString(), message: error.message, line: error.location?.line });
    }
  }
  return issues;
}

export async function ensureVaultRecovered(repository: VaultRepository): Promise<VaultJournalRecoveryState> {
  const state = repository.recoverPendingJournal
    ? await repository.recoverPendingJournal()
    : await recoverPersistedVaultJournal(repository);
  if (state === "failed") {
    throw new VaultRecoveryFailedError();
  }
  return state;
}

export async function commitVaultUnitOfWork(
  repository: VaultRepository,
  document: WorkspaceDocument,
  previousHashes: Record<string, string>,
  previousSnapshot: VaultFileSet | null,
  options: { overwriteExternal?: boolean; pathsOnDisk?: Set<string> } = {}
): Promise<VaultCommitOutcome> {
  let plan: WorkspaceExportPlan;
  try {
    plan = buildExportPlan(document, { previousSnapshot });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    return {
      result: { ok: false, conflicts: [{ path: "export", reason: message }], written: [] },
      conflicts: createConflictState([{ kind: "parse-invalid", path: "export", message }]),
      postWriteIssues: [{ path: "export", message }]
    };
  }

  const preWrite = validateManagedFileSet(plan.fileSet);
  if (preWrite.length) {
    return {
      result: { ok: false, conflicts: [], written: [] },
      conflicts: createConflictState(
        preWrite.map((item) => ({
          kind: "parse-invalid" as const,
          path: item.path,
          message: item.message,
          line: item.line
        }))
      ),
      postWriteIssues: preWrite
    };
  }

  let effectiveHashes = previousHashes;
  let snapshotForChanges = previousSnapshot;
  let pathsOnDisk = options.pathsOnDisk;
  if (options.overwriteExternal) {
    const snapshot = await repository.open();
    effectiveHashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
    snapshotForChanges = snapshot.fileSet;
    pathsOnDisk = snapshot.pathsOnDisk;
  }

  const changes = buildVaultChangeSet(plan, snapshotForChanges, effectiveHashes, pathsOnDisk);
  if (!changes.length) {
    return { result: { ok: true, conflicts: [], written: [] }, conflicts: null, postWriteIssues: [] };
  }

  const preflight = await preflightCommitChanges(repository, changes);
  if (preflight.length) {
    return {
      result: { ok: false, conflicts: preflight, written: [] },
      conflicts: createConflictState(
        preflight.map((item) => ({
          kind: "version-mismatch" as const,
          path: item.path,
          message: item.reason
        }))
      ),
      postWriteIssues: []
    };
  }

  const journal = new VaultJournal(repository);
  const changePaths = changes.flatMap((change) => {
    const paths = [change.path.toString()];
    if (change.moveFrom) paths.push(change.moveFrom.toString());
    return paths;
  });
  await journal.capture(changePaths);
  await persistVaultJournal(repository, journal.getEntries(), changes);

  let result: CommitResult;
  try {
    result = await repository.commit(changes);
  } catch (cause) {
    await journal.rollback();
    const message = cause instanceof Error ? cause.message : String(cause);
    return {
      result: { ok: false, conflicts: [{ path: "*", reason: message }], written: [] },
      conflicts: createConflictState([{ kind: "version-mismatch", path: "*", message }]),
      postWriteIssues: []
    };
  }

  if (!result.ok) {
    await journal.rollback();
    return {
      result,
      conflicts: createConflictState(
        result.conflicts.map((item) => ({
          kind: "version-mismatch" as const,
          path: item.path,
          message: item.reason
        }))
      ),
      postWriteIssues: []
    };
  }

  const writtenOk = await verifyCommitWritten(repository, changes);
  if (!writtenOk) {
    const rollback = await journal.rollback();
    return {
      result: {
        ok: false,
        conflicts: [{ path: "*", reason: rollback.ok ? "写入校验失败" : "写入校验失败且回滚失败" }],
        written: []
      },
      conflicts: createConflictState([
        { kind: "version-mismatch", path: "*", message: "提交后校验失败，journal 已保留" }
      ]),
      postWriteIssues: []
    };
  }

  const snapshot = await repository.open();
  const postWriteIssues = validateManagedFileSet(snapshot.fileSet);
  if (postWriteIssues.length) {
    const rollback = await journal.rollback();
    return {
      result: {
        ok: false,
        conflicts: [],
        written: []
      },
      conflicts: createConflictState(
        postWriteIssues.map((item) => ({
          kind: "parse-invalid" as const,
          path: item.path,
          message: item.message,
          line: item.line
        }))
      ),
      postWriteIssues
    };
  }

  await writePersistedEntityPathIndex(repository, buildEntityPathIndexFromFileSet(snapshot.fileSet));
  journal.clear();
  await clearPersistedVaultJournal(repository);
  return { result, conflicts: null, postWriteIssues };
}

export function workspaceFromVaultFileSet(fileSet: VaultFileSet): {
  document: WorkspaceDocument | null;
  errors: Array<{ path: string; message: string; line?: number }>;
} {
  const parsed = parseVaultFileSet(fileSet);
  if (parsed.errors.length) {
    return {
      document: null,
      errors: parsed.errors.map((item) => ({ path: item.path, message: item.message }))
    };
  }
  return { document: semanticModelToWorkspaceDocument(parsed.model), errors: [] };
}

export function verifyVaultRoundTrip(source: WorkspaceDocument, fileSet: VaultFileSet): Array<{ path: string; message: string }> {
  const parsed = parseVaultFileSet(fileSet);
  if (parsed.errors.length) return parsed.errors;
  const rebuilt = semanticModelToWorkspaceDocument(parsed.model);
  return compareWorkspaceSemantics(source, rebuilt);
}

export function hashesAfterCommit(fileSet: VaultFileSet, pathsOnDisk?: Set<string>): Record<string, string> {
  return fileHashesFromFileSet(fileSet, pathsOnDisk);
}

export type { VaultChangeSetItem };
export type { VaultJournalRecoveryState } from "./vault-recovery-errors";
