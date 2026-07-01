import { parseVaultEntityFile } from "../codec/parse-vault-file";
import type { VaultFileSet } from "../model/entity-types";
import { VaultPath } from "../model/vault-path";

/** Stable entity ID → relative vault path. */
export type VaultPathIndex = Map<string, string>;

export function buildPathIndexFromFileSet(fileSet: VaultFileSet): VaultPathIndex {
  const index: VaultPathIndex = new Map();
  const all = [fileSet.manifest, ...fileSet.files, ...fileSet.canvasFiles, ...(fileSet.preservedFiles ?? [])];
  for (const file of all) {
    const parsed = parseVaultEntityFile(file.content, file.path.toString());
    if (parsed.ok && parsed.value?.id) {
      index.set(parsed.value.id, file.path.toString());
      if (parsed.value.type === "narrative-view" && parsed.value.canvasFile) {
        const parent = file.path.dirname();
        if (parent) {
          index.set(`${parsed.value.id}--canvas`, parent.child(parsed.value.canvasFile).toString());
        }
      }
    }
  }
  return index;
}

export function resolveEntityPath(id: string, defaultPath: VaultPath, index: VaultPathIndex): VaultPath {
  const existing = index.get(id);
  if (!existing) return defaultPath;
  try {
    return VaultPath.fromString(existing);
  } catch {
    return defaultPath;
  }
}

export function readVaultIdFromManifest(fileSet: VaultFileSet): string | null {
  const parsed = parseVaultEntityFile(fileSet.manifest.content, fileSet.manifest.path.toString());
  if (parsed.ok && parsed.value?.type === "vault") return parsed.value.id;
  return null;
}
