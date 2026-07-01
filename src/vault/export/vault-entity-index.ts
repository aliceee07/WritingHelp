import { parseVaultEntityFile } from "../codec/parse-vault-file";
import type { VersionedTextFile } from "../model/versioned-text-file";
import { buildPathIndexFromFileSet } from "./vault-path-index";

export const VAULT_ENTITY_INDEX_PATH = ".actcanvas/entity-path-index.json";

/** Stable entity ID → relative vault path (includes `--canvas` suffix keys). */
export type VaultEntityPathIndex = Record<string, string>;

export function buildEntityPathIndexFromFileSet(
  fileSet: import("../model/entity-types").VaultFileSet
): VaultEntityPathIndex {
  const index: VaultEntityPathIndex = {};
  for (const [entityId, path] of buildPathIndexFromFileSet(fileSet)) {
    index[entityId] = path;
  }
  return index;
}

export function knownManagedPathsFromEntityIndex(index: VaultEntityPathIndex): Set<string> {
  return new Set(Object.values(index));
}

export async function readPersistedEntityPathIndex(repository: {
  readRecoveryFile?: (relativePath: string) => Promise<string | null>;
}): Promise<VaultEntityPathIndex> {
  if (!repository.readRecoveryFile) return {};
  const raw = await repository.readRecoveryFile(VAULT_ENTITY_INDEX_PATH);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as VaultEntityPathIndex;
  } catch {
    return {};
  }
}

export async function writePersistedEntityPathIndex(
  repository: { writeRecoveryFile?: (relativePath: string, content: string) => Promise<void> },
  index: VaultEntityPathIndex
): Promise<void> {
  if (!repository.writeRecoveryFile) return;
  await repository.writeRecoveryFile(VAULT_ENTITY_INDEX_PATH, JSON.stringify(index, null, 2));
}

export function mergeEntityPathIndexes(
  persisted: VaultEntityPathIndex,
  current: VaultEntityPathIndex
): VaultEntityPathIndex {
  return { ...persisted, ...current };
}

export interface VaultEntityPathUnresolved {
  entityId: string;
  path: string;
  message: string;
}

export interface VaultEntityPathOwnershipError {
  path: string;
  message: string;
  entityId: string;
}

/** Align persisted index with on-disk entity locations (external rename / archive moves). */
export function reconcileEntityPathIndex(
  files: VersionedTextFile[],
  persisted: VaultEntityPathIndex
): {
  index: VaultEntityPathIndex;
  knownManagedPaths: Set<string>;
  unresolved: VaultEntityPathUnresolved[];
} {
  const byPath = new Map(files.map((file) => [file.path.toString(), file]));
  const index: VaultEntityPathIndex = { ...persisted };
  const knownManagedPaths = new Set<string>();
  const unresolved: VaultEntityPathUnresolved[] = [];

  for (const [entityId, indexedPath] of Object.entries(persisted)) {
    if (byPath.has(indexedPath)) {
      knownManagedPaths.add(indexedPath);
      continue;
    }
    const relocated = files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.id === entityId;
    });
    if (relocated) {
      const path = relocated.path.toString();
      index[entityId] = path;
      knownManagedPaths.add(path);
      continue;
    }
    unresolved.push({
      entityId,
      path: indexedPath,
      message: `受管实体 ${entityId} 在索引路径 ${indexedPath} 缺失，且磁盘上找不到同 ID 文件`
    });
  }

  for (const file of files) {
    if (file.path.toString().endsWith(".canvas")) {
      knownManagedPaths.add(file.path.toString());
    }
  }

  return { index, knownManagedPaths, unresolved };
}

export function ownershipErrorsFromUnresolved(
  unresolved: VaultEntityPathUnresolved[]
): VaultEntityPathOwnershipError[] {
  return unresolved.map((item) => ({
    entityId: item.entityId,
    path: item.path,
    message: item.message
  }));
}

export function resolvedEntityPathIndexForPartition(
  index: VaultEntityPathIndex,
  unresolved: VaultEntityPathUnresolved[]
): VaultEntityPathIndex {
  const blocked = new Set(unresolved.map((item) => item.entityId));
  const resolved: VaultEntityPathIndex = {};
  for (const [entityId, path] of Object.entries(index)) {
    if (!blocked.has(entityId)) resolved[entityId] = path;
  }
  return resolved;
}

export async function persistReconciledEntityPathIndex(
  repository: { writeRecoveryFile?: (relativePath: string, content: string) => Promise<void> },
  fileSet: Pick<
    import("../model/entity-types").VaultFileSet,
    "entityPathIndex" | "entityPathOwnershipErrors"
  >
): Promise<void> {
  if (fileSet.entityPathOwnershipErrors?.length) return;
  if (!fileSet.entityPathIndex || !Object.keys(fileSet.entityPathIndex).length) return;
  await writePersistedEntityPathIndex(repository, fileSet.entityPathIndex);
}
