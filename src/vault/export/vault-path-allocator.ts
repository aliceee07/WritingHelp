import { parseVaultEntityFile } from "../codec/parse-vault-file";
import type { VersionedTextFile } from "../model/versioned-text-file";
import { VaultPath } from "../model/vault-path";

export function pathWithStableSuffix(path: VaultPath, stableId: string): VaultPath {
  const str = path.toString();
  const shortId = stableId.includes("-") ? stableId.split("-").pop()! : stableId;
  const suffix = shortId.slice(0, 12);
  if (str.endsWith(".md")) {
    const base = str.slice(0, -3);
    return VaultPath.fromString(`${base}__${suffix}.md`);
  }
  if (str.endsWith(".canvas")) {
    const base = str.slice(0, -7);
    return VaultPath.fromString(`${base}__${suffix}.canvas`);
  }
  return VaultPath.fromString(`${str}__${suffix}`);
}

export class VaultPathAllocator {
  private readonly used = new Set<string>();
  private readonly ownerByPath = new Map<string, string>();

  registerExisting(paths: Iterable<string | VersionedTextFile>): void {
    for (const entry of paths) {
      if (typeof entry === "string") {
        this.used.add(entry.replace(/\\/g, "/"));
        continue;
      }
      const path = entry.path.toString();
      this.used.add(path);
      const parsed = parseVaultEntityFile(entry.content, path);
      if (parsed.ok && parsed.value?.id) {
        this.ownerByPath.set(path, parsed.value.id);
      }
    }
  }

  registerOwned(path: string, stableId: string): void {
    const normalized = path.replace(/\\/g, "/");
    this.used.add(normalized);
    this.ownerByPath.set(normalized, stableId);
  }

  allocate(preferred: VaultPath, stableId: string): VaultPath {
    const preferredKey = preferred.toString();
    if (this.used.has(preferredKey) && this.ownerByPath.get(preferredKey) === stableId) {
      return preferred;
    }
    if (!this.used.has(preferredKey)) {
      this.used.add(preferredKey);
      this.ownerByPath.set(preferredKey, stableId);
      return preferred;
    }
    const suffixed = pathWithStableSuffix(preferred, stableId);
    const suffixedKey = suffixed.toString();
    if (!this.used.has(suffixedKey)) {
      this.used.add(suffixedKey);
      this.ownerByPath.set(suffixedKey, stableId);
      return suffixed;
    }
    const full = VaultPath.fromString(`${preferredKey}__${stableId}`);
    const fullKey = full.toString();
    this.used.add(fullKey);
    this.ownerByPath.set(fullKey, stableId);
    return full;
  }
}

export function validateUniquePaths(paths: string[]): Array<{ path: string; message: string }> {
  const counts = new Map<string, number>();
  for (const path of paths) counts.set(path, (counts.get(path) ?? 0) + 1);
  const issues: Array<{ path: string; message: string }> = [];
  for (const [path, count] of counts) {
    if (count > 1) issues.push({ path, message: `路径重复：${path}` });
  }
  return issues;
}

export function allManagedPathsFromPlan(fileSet: import("../model/entity-types").VaultFileSet): string[] {
  return [
    fileSet.manifest.path.toString(),
    ...fileSet.files.map((file) => file.path.toString()),
    ...fileSet.canvasFiles.map((file) => file.path.toString())
  ];
}
