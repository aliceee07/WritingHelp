import { createContentHash } from "../model/file-version";
import type { VaultFileSet } from "../model/entity-types";
import { VaultPath } from "../model/vault-path";
import type { CommitFileChange } from "../repository/vault-repository-types";
import type { WorkspaceExportPlan } from "../export/workspace-to-vault";
import { isPreservedVaultPath } from "../export/vault-managed-paths";
import { parseVaultEntityFile } from "../codec/parse-vault-file";

export interface VaultChangeSetItem extends CommitFileChange {
  op: "create" | "update" | "move" | "delete";
}

function allManagedFiles(fileSet: VaultFileSet) {
  return [fileSet.manifest, ...fileSet.files, ...fileSet.canvasFiles];
}

function entityIdByPath(fileSet: VaultFileSet): Map<string, string> {
  const map = new Map<string, string>();
  for (const file of allManagedFiles(fileSet)) {
    const parsed = parseVaultEntityFile(file.content, file.path.toString());
    if (parsed.ok && parsed.value?.id) map.set(file.path.toString(), parsed.value.id);
  }
  return map;
}

function existsOnDisk(path: string, pathsOnDisk?: Set<string>): boolean {
  if (!pathsOnDisk) return true;
  return pathsOnDisk.has(path);
}

function isSyntheticEmptyManifest(path: string, previous: { content: string } | undefined, pathsOnDisk?: Set<string>): boolean {
  if (path !== "ActCanvas.md" || !previous) return false;
  if (!previous.content.trim()) {
    return !existsOnDisk(path, pathsOnDisk);
  }
  return false;
}

export function buildVaultChangeSet(
  exported: WorkspaceExportPlan,
  previousSnapshot: VaultFileSet | null,
  previousHashes: Record<string, string>,
  pathsOnDisk?: Set<string>
): VaultChangeSetItem[] {
  const nextFiles = allManagedFiles(exported.fileSet);
  const nextByPath = new Map(nextFiles.map((file) => [file.path.toString(), file]));
  const previousByPath = previousSnapshot
    ? new Map(allManagedFiles(previousSnapshot).map((file) => [file.path.toString(), file]))
    : new Map<string, (typeof nextFiles)[number]>();

  const prevIds = previousSnapshot ? entityIdByPath(previousSnapshot) : new Map<string, string>();
  const nextIds = entityIdByPath(exported.fileSet);
  const prevPathById = new Map([...prevIds.entries()].map(([path, id]) => [id, path]));
  const usedRenames = new Set<string>();

  const changes: VaultChangeSetItem[] = [];

  for (const file of nextFiles) {
    const path = file.path.toString();
    if (isPreservedVaultPath(path)) continue;
    const hash = createContentHash(file.content);
    const entityId = nextIds.get(path);
    const previousPath = entityId ? prevPathById.get(entityId) : undefined;
    const previous = previousByPath.get(path) ?? (previousPath ? previousByPath.get(previousPath) : undefined);
    const expectedHash =
      previousPath && previousPath !== path
        ? previousHashes[previousPath] ?? previous?.version.hash
        : previousHashes[path];

    if (previousPath && previousPath !== path && previous && !usedRenames.has(previousPath)) {
      if (!existsOnDisk(previousPath, pathsOnDisk) && existsOnDisk(path, pathsOnDisk)) {
        if (previous.version.hash === hash) continue;
        changes.push({
          op: "update",
          path: file.path,
          content: file.content,
          expectedHash: expectedHash ?? previous.version.hash
        });
        continue;
      }
      usedRenames.add(previousPath);
      changes.push({
        op: "move",
        path: file.path,
        moveFrom: VaultPath.fromString(previousPath),
        content: file.content,
        expectedHash: expectedHash ?? previous.version.hash
      });
      continue;
    }

    if (isSyntheticEmptyManifest(path, previous, pathsOnDisk) || (!previous && expectedHash === undefined)) {
      changes.push({ op: "create", path: file.path, content: file.content });
      continue;
    }

    if (!previous && expectedHash !== undefined) {
      changes.push({ op: "create", path: file.path, content: file.content });
      continue;
    }

    if (!previous) {
      changes.push({ op: "create", path: file.path, content: file.content });
      continue;
    }

    if (!existsOnDisk(path, pathsOnDisk) && !existsOnDisk(previousPath ?? path, pathsOnDisk)) {
      changes.push({ op: "create", path: file.path, content: file.content });
      continue;
    }

    if (previous.version.hash === hash) continue;

    if (previous) {
      changes.push({
        op: "update",
        path: file.path,
        content: file.content,
        expectedHash: expectedHash ?? previous.version.hash
      });
      continue;
    }

    changes.push({ op: "create", path: file.path, content: file.content, expectedHash });
  }

  for (const [path, previous] of previousByPath) {
    if (isPreservedVaultPath(path)) continue;
    if (nextByPath.has(path)) continue;
    const entityId = prevIds.get(path);
    if (entityId && [...nextIds.entries()].some(([nextPath, id]) => id === entityId && nextPath !== path)) {
      continue;
    }
    if (!existsOnDisk(path, pathsOnDisk)) continue;
    changes.push({
      op: "delete",
      path: previous.path,
      expectedHash: previousHashes[path] ?? previous.version.hash,
      delete: true
    });
  }

  return changes;
}

export async function preflightCommitChanges(
  repository: { read(path: VaultPath): Promise<{ file: { version: { hash: string } } | null }> },
  changes: VaultChangeSetItem[]
): Promise<Array<{ path: string; reason: string }>> {
  const conflicts: Array<{ path: string; reason: string }> = [];
  for (const change of changes) {
    if (isPreservedVaultPath(change.path.toString())) {
      conflicts.push({ path: change.path.toString(), reason: "禁止修改保留文件" });
      continue;
    }
    if (change.op === "create") {
      const existing = await repository.read(change.path);
      if (existing.file) {
        conflicts.push({ path: change.path.toString(), reason: "创建冲突：目标路径已存在" });
      }
      continue;
    }
    const targetPath = change.moveFrom ?? change.path;
    const existing = await repository.read(targetPath);
    if (!existing.file) {
      conflicts.push({ path: targetPath.toString(), reason: "版本 hash 不匹配：文件缺失" });
      continue;
    }
    if (change.expectedHash !== undefined && existing.file.version.hash !== change.expectedHash) {
      conflicts.push({ path: targetPath.toString(), reason: "版本 hash 不匹配" });
    }
  }
  return conflicts;
}
