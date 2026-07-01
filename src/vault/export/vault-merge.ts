import type { VaultFileSet } from "../model/entity-types";
import type { VersionedTextFile } from "../model/versioned-text-file";
import { parseVaultEntityFile } from "../codec/parse-vault-file";
import { splitMarkdownFile, joinMarkdownFile } from "../codec/frontmatter";
import { USER_ZONE_MARKER } from "../codec/markdown-body";
import { isManagedTerritoryPath, isPreservedVaultPath } from "./vault-managed-paths";

export { isPreservedVaultPath, isManagedTerritoryPath } from "./vault-managed-paths";

export interface PartitionVaultFilesOptions {
  /** Paths known as managed from manifest / previous snapshot / stable ID index. */
  knownManagedPaths?: Set<string>;
  /** Persisted entityId → path index (.actcanvas/entity-path-index.json). */
  entityPathIndex?: Record<string, string>;
}

export interface PartitionVaultFilesResult {
  managed: VersionedTextFile[];
  preserved: VersionedTextFile[];
  errors: Array<{ path: string; message: string }>;
}

function isManagedEntityContent(file: VersionedTextFile): boolean {
  const path = file.path.toString();
  if (path.endsWith(".canvas")) return true;
  const parsed = parseVaultEntityFile(file.content, path);
  return Boolean(parsed.ok && parsed.value);
}

export function partitionVaultFiles(
  files: VersionedTextFile[],
  options: PartitionVaultFilesOptions = {}
): PartitionVaultFilesResult {
  const knownManagedPaths = new Set(options.knownManagedPaths ?? []);
  for (const path of Object.values(options.entityPathIndex ?? {})) {
    knownManagedPaths.add(path);
  }
  const indexedPaths = new Set(Object.values(options.entityPathIndex ?? {}));
  const managed: VersionedTextFile[] = [];
  const preserved: VersionedTextFile[] = [];
  const errors: Array<{ path: string; message: string }> = [];

  for (const file of files) {
    const path = file.path.toString();
    if (isPreservedVaultPath(path)) {
      preserved.push(file);
      continue;
    }
    if (isManagedEntityContent(file)) {
      if (!path.endsWith(".canvas")) {
        const parsed = parseVaultEntityFile(file.content, path);
        if (!parsed.ok || !parsed.value) {
          errors.push({
            path,
            message: parsed.errors.map((item) => item.message).join("；") || "受管实体解析失败"
          });
        }
      }
      managed.push(file);
      continue;
    }
    if (knownManagedPaths.has(path) || indexedPaths.has(path) || isManagedTerritoryPath(path)) {
      const parsed = parseVaultEntityFile(file.content, path);
      errors.push({
        path,
        message: parsed.errors.map((item) => item.message).join("；") || "受管路径解析失败"
      });
      managed.push(file);
      continue;
    }
    preserved.push(file);
  }

  return { managed, preserved, errors };
}

export function buildKnownManagedPathsFromFileSet(fileSet: VaultFileSet): Set<string> {
  const paths = new Set<string>();
  paths.add(fileSet.manifest.path.toString());
  for (const file of [...fileSet.files, ...fileSet.canvasFiles]) {
    paths.add(file.path.toString());
  }
  return paths;
}

export function mergeManagedFileContent(generated: string, previous?: string): string {
  if (!previous) return generated;
  const genSplit = splitMarkdownFile(generated);
  const prevSplit = splitMarkdownFile(previous);
  const genParsed = parseVaultEntityFile(generated);
  const prevParsed = parseVaultEntityFile(previous);
  if (!genParsed.ok || !genParsed.value || !prevParsed.ok || !prevParsed.value) return generated;
  if (genParsed.value.id !== prevParsed.value.id) return generated;

  const genYaml = genSplit.frontmatter;
  const prevYaml = prevSplit.frontmatter;
  const mergedYaml: Record<string, unknown> = { ...prevYaml, ...genYaml };
  for (const [key, value] of Object.entries(prevYaml)) {
    if (!(key in genYaml) && !["actcanvas-type", "actcanvas-schema", "actcanvas-id"].includes(key)) {
      mergedYaml[key] = value;
    }
  }

  let body = genSplit.body;
  if (prevSplit.body.includes(USER_ZONE_MARKER) && !genSplit.body.includes(USER_ZONE_MARKER)) {
    const userStart = prevSplit.body.indexOf(USER_ZONE_MARKER);
    if (userStart >= 0) body = `${genSplit.body.trimEnd()}\n\n${prevSplit.body.slice(userStart)}`;
  } else if (!genSplit.body.trim() && prevSplit.body.trim()) {
    body = prevSplit.body;
  }

  return joinMarkdownFile(mergedYaml, body, genSplit.lineEnding);
}

export function mergeExportWithSnapshot(exported: VaultFileSet, previous: VaultFileSet | null): VaultFileSet {
  if (!previous) return exported;
  const prevById = new Map<string, VersionedTextFile>();
  for (const file of [...previous.files, previous.manifest]) {
    const parsed = parseVaultEntityFile(file.content, file.path.toString());
    if (parsed.ok && parsed.value?.id) prevById.set(parsed.value.id, file);
  }

  const mergedFiles = exported.files.map((file) => {
    const parsed = parseVaultEntityFile(file.content, file.path.toString());
    if (!parsed.ok || !parsed.value?.id) return file;
    const prev = prevById.get(parsed.value.id);
    if (!prev) return file;
    return { ...file, content: mergeManagedFileContent(file.content, prev.content) };
  });

  const managedPaths = new Set([
    exported.manifest.path.toString(),
    ...mergedFiles.map((f) => f.path.toString()),
    ...exported.canvasFiles.map((f) => f.path.toString())
  ]);

  const preserved = [...(previous.preservedFiles ?? [])];
  for (const file of previous.files) {
    const path = file.path.toString();
    if (managedPaths.has(path)) continue;
    if (isPreservedVaultPath(path)) {
      if (!preserved.some((item) => item.path.toString() === path)) preserved.push(file);
      continue;
    }
    const parsed = parseVaultEntityFile(file.content, path);
    if (parsed.ok && parsed.value?.id) continue;
    if (!preserved.some((item) => item.path.toString() === path)) preserved.push(file);
  }

  return {
    manifest: exported.manifest,
    files: mergedFiles,
    canvasFiles: exported.canvasFiles,
    preservedFiles: preserved
  };
}
