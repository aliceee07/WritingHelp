import type { VersionedTextFile } from "../model/versioned-text-file";
import type { VaultWatchEvent } from "../repository/vault-repository-types";
import { parseVaultEntityFile } from "../codec/parse-vault-file";

export interface VaultWatcherSnapshot {
  hashes: Map<string, string>;
  paths: Set<string>;
  entityIdByPath: Map<string, string>;
}

export function snapshotFromFiles(files: Iterable<VersionedTextFile>): VaultWatcherSnapshot {
  const hashes = new Map<string, string>();
  const paths = new Set<string>();
  const entityIdByPath = new Map<string, string>();
  for (const file of files) {
    const path = file.path.toString();
    paths.add(path);
    hashes.set(path, file.version.hash);
    const parsed = parseVaultEntityFile(file.content, path);
    if (parsed.ok && parsed.value?.id) entityIdByPath.set(path, parsed.value.id);
  }
  return { hashes, paths, entityIdByPath };
}

export function detectVaultWatchEvents(
  previous: VaultWatcherSnapshot,
  current: VaultWatcherSnapshot
): VaultWatchEvent[] {
  const events: VaultWatchEvent[] = [];
  const changed: string[] = [];
  const deleted: string[] = [];
  const added: string[] = [];

  for (const path of previous.paths) {
    if (!current.paths.has(path)) deleted.push(path);
  }
  for (const path of current.paths) {
    if (!previous.paths.has(path)) {
      added.push(path);
      continue;
    }
    if (previous.hashes.get(path) !== current.hashes.get(path)) changed.push(path);
  }

  const usedRenames = new Set<string>();
  for (const path of deleted) {
    const entityId = previous.entityIdByPath.get(path);
    if (!entityId) continue;
    const renamedTo = [...added].find(
      (candidate) => !usedRenames.has(candidate) && current.entityIdByPath.get(candidate) === entityId
    );
    if (renamedTo) {
      usedRenames.add(renamedTo);
      events.push({ type: "rename", from: path, to: renamedTo, entityId });
    }
  }

  for (const path of deleted) {
    if (previous.entityIdByPath.has(path)) {
      const renamed = events.some((event) => event.type === "rename" && event.from === path);
      if (!renamed) events.push({ type: "delete", path, entityId: previous.entityIdByPath.get(path) });
    } else {
      events.push({ type: "delete", path });
    }
  }

  const modified = changed.filter((path) => !usedRenames.has(path));
  if (modified.length) events.push({ type: "change", paths: modified });

  const created = added.filter((path) => !usedRenames.has(path));
  if (created.length) events.push({ type: "change", paths: created });

  return events;
}
