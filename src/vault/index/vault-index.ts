import type { VaultEntityType } from "../model/vault-schema";
import type { VaultPath } from "../model/vault-path";
import type { FileVersion } from "../model/file-version";
import type { VaultParseWarning } from "../model/parse-result";

export interface VaultIndexEntry {
  entityId: string;
  entityType: VaultEntityType;
  path: VaultPath;
  version?: FileVersion;
}

export interface VaultIndexIssue {
  code: string;
  message: string;
  entityId?: string;
  path?: string;
  relatedId?: string;
}

export interface VaultIndex {
  byEntityId: Map<string, VaultIndexEntry>;
  byPath: Map<string, VaultIndexEntry>;
  issues: VaultIndexIssue[];
}

export interface VaultIndexBuildInput {
  entries: VaultIndexEntry[];
  references?: Array<{ fromId: string; toId: string; label: string }>;
}

export function buildVaultIndex(input: VaultIndexBuildInput): VaultIndex {
  const byEntityId = new Map<string, VaultIndexEntry>();
  const byPath = new Map<string, VaultIndexEntry>();
  const issues: VaultIndexIssue[] = [];

  for (const entry of input.entries) {
    const pathKey = entry.path.toString();
    const existingById = byEntityId.get(entry.entityId);
    if (existingById) {
      issues.push({
        code: "duplicate-entity-id",
        message: `实体 ID ${entry.entityId} 重复出现在 ${existingById.path.toString()} 与 ${pathKey}`,
        entityId: entry.entityId,
        path: pathKey
      });
    }
    const existingByPath = byPath.get(pathKey);
    if (existingByPath) {
      issues.push({
        code: "duplicate-path",
        message: `路径 ${pathKey} 被多个实体占用`,
        path: pathKey,
        entityId: entry.entityId
      });
    }
    byEntityId.set(entry.entityId, entry);
    byPath.set(pathKey, entry);
  }

  for (const reference of input.references ?? []) {
    if (!byEntityId.has(reference.toId)) {
      issues.push({
        code: "dangling-reference",
        message: `${reference.fromId} 引用了不存在的实体 ${reference.toId}（${reference.label}）`,
        entityId: reference.fromId,
        relatedId: reference.toId
      });
    }
  }

  return { byEntityId, byPath, issues };
}

export function vaultIndexWarnings(index: VaultIndex): VaultParseWarning[] {
  return index.issues.map((issue) => ({
    code: issue.code,
    message: issue.message,
    location: { path: issue.path, field: issue.entityId }
  }));
}

export function lookupEntityById(index: VaultIndex, entityId: string): VaultIndexEntry | undefined {
  return index.byEntityId.get(entityId);
}

export function lookupEntityByPath(index: VaultIndex, path: VaultPath): VaultIndexEntry | undefined {
  return index.byPath.get(path.toString());
}
