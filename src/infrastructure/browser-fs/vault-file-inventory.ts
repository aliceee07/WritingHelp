import { VaultPath } from "../../vault/model/vault-path";
import { createContentHash } from "../../vault/model/file-version";
import type { VaultOpaqueFile } from "../../vault/model/vault-opaque-file";
import type { VersionedTextFile } from "../../vault/model/versioned-text-file";
import { detectLineEnding } from "../../vault/model/versioned-text-file";
import { isPreservedVaultPath } from "../../vault/export/vault-managed-paths";

export type VaultInventoryFileKind = "text-candidate" | "opaque";

export interface VaultFileInventoryEntry {
  path: string;
  byteLength: number;
  lastModified: number;
  mediaType: string;
  kind: VaultInventoryFileKind;
}

const TEXT_EXTENSIONS = new Set(["md", "markdown", "canvas", "json", "yaml", "yml", "txt"]);

const BINARY_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "bmp",
  "ico",
  "avif",
  "pdf",
  "mp3",
  "wav",
  "ogg",
  "flac",
  "m4a",
  "aac",
  "zip",
  "gz",
  "tar",
  "7z",
  "rar",
  "bz2",
  "mp4",
  "webm",
  "mov",
  "mkv",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "exe",
  "dll",
  "bin",
  "dat"
]);

const OPAQUE_MEDIA_PREFIXES = [
  "image/",
  "audio/",
  "video/",
  "application/pdf",
  "application/zip",
  "application/gzip",
  "application/x-zip",
  "application/x-7z"
];

function vaultPathExtension(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  if (!normalized.includes(".")) return "";
  return normalized.split(".").pop()!.toLowerCase();
}

export function classifyVaultFileKind(path: string, mediaType: string): VaultInventoryFileKind {
  const normalized = path.replace(/\\/g, "/");
  const extension = vaultPathExtension(path);

  if (normalized.startsWith(".obsidian/")) return "opaque";
  if (normalized.startsWith(".actcanvas/") && extension === "json") return "text-candidate";
  if (TEXT_EXTENSIONS.has(extension)) return "text-candidate";
  if (BINARY_EXTENSIONS.has(extension)) return "opaque";

  const lowered = mediaType.toLowerCase();
  if (lowered.startsWith("text/")) return "text-candidate";
  if (lowered.includes("json") || lowered.includes("javascript") || lowered.includes("yaml")) {
    return "text-candidate";
  }
  if (OPAQUE_MEDIA_PREFIXES.some((prefix) => lowered.startsWith(prefix))) return "opaque";
  if (lowered === "application/octet-stream") return "opaque";
  if (!extension && !lowered) return "opaque";
  if (!extension) return "opaque";

  return "opaque";
}

export function isOpaqueVaultPath(path: string, mediaType = ""): boolean {
  return classifyVaultFileKind(path, mediaType) === "opaque";
}

export function createOpaqueMetadataVersion(
  path: string,
  byteLength: number,
  lastModified: number
): VaultOpaqueFile["version"] {
  const hash = createContentHash(`${path}\0${byteLength}\0${lastModified}`);
  return { hash, updatedAt: new Date(lastModified).toISOString() };
}

export function inventoryEntryChanged(
  previous: VaultFileInventoryEntry | undefined,
  current: VaultFileInventoryEntry
): boolean {
  if (!previous) return true;
  return previous.byteLength !== current.byteLength || previous.lastModified !== current.lastModified;
}

export function diffInventory(
  previous: Map<string, VaultFileInventoryEntry>,
  current: Map<string, VaultFileInventoryEntry>
): { added: string[]; changed: string[]; removed: string[] } {
  const added: string[] = [];
  const changed: string[] = [];
  const removed: string[] = [];
  for (const path of previous.keys()) {
    if (!current.has(path)) removed.push(path);
  }
  for (const [path, entry] of current) {
    if (!previous.has(path)) {
      added.push(path);
      continue;
    }
    if (inventoryEntryChanged(previous.get(path), entry)) changed.push(path);
  }
  return { added, changed, removed };
}

export async function scanDirectoryInventory(
  handle: FileSystemDirectoryHandle,
  prefix = ""
): Promise<Map<string, VaultFileInventoryEntry>> {
  const inventory = new Map<string, VaultFileInventoryEntry>();
  const directory = handle as FileSystemDirectoryHandle & {
    values(): AsyncIterableIterator<FileSystemHandle>;
  };
  for await (const entry of directory.values()) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === "directory") {
      const nested = await scanDirectoryInventory(entry as FileSystemDirectoryHandle, relativePath);
      for (const [path, item] of nested) inventory.set(path, item);
      continue;
    }
    const fileHandle = entry as FileSystemFileHandle;
    const file = await fileHandle.getFile();
    const mediaType = file.type;
    inventory.set(relativePath, {
      path: relativePath,
      byteLength: file.size,
      lastModified: file.lastModified,
      mediaType,
      kind: classifyVaultFileKind(relativePath, mediaType)
    });
  }
  return inventory;
}

export function opaqueFileFromInventory(entry: VaultFileInventoryEntry): VaultOpaqueFile {
  return {
    path: VaultPath.fromString(entry.path),
    byteLength: entry.byteLength,
    lastModified: entry.lastModified,
    mediaType: entry.mediaType,
    version: createOpaqueMetadataVersion(entry.path, entry.byteLength, entry.lastModified)
  };
}

export function versionedTextFileFromContent(path: string, content: string): VersionedTextFile {
  return {
    path: VaultPath.fromString(path),
    content,
    encoding: "utf-8",
    version: { hash: createContentHash(content), updatedAt: new Date().toISOString() },
    lineEnding: detectLineEnding(content)
  };
}

export function shouldReadTextOnOpen(path: string, kind: VaultInventoryFileKind): boolean {
  if (kind === "opaque") return false;
  const normalized = path.replace(/\\/g, "/");
  if (normalized.startsWith(".obsidian/")) return false;
  if (normalized.startsWith(".actcanvas/")) return normalized.endsWith(".json");
  if (path === "ActCanvas.md" || path.endsWith(".canvas")) return true;
  if (isPreservedVaultPath(path)) return path.endsWith(".md") || path.endsWith(".markdown");
  return path.endsWith(".md") || path.endsWith(".markdown") || path.endsWith(".canvas");
}

export interface ReadVaultTextOptions {
  textReadLog?: string[];
}

export async function readVaultTextFile(
  root: FileSystemDirectoryHandle,
  path: string,
  options: ReadVaultTextOptions = {}
): Promise<VersionedTextFile> {
  const segments = path.split("/");
  const fileName = segments.pop();
  if (!fileName) throw new Error(`invalid vault path: ${path}`);
  let current = root;
  for (const segment of segments) {
    current = await current.getDirectoryHandle(segment);
  }
  const fileHandle = await current.getFileHandle(fileName);
  const diskFile = await fileHandle.getFile();
  if (classifyVaultFileKind(path, diskFile.type) === "opaque") {
    throw new Error(`opaque vault file: ${path}`);
  }
  options.textReadLog?.push(path);
  const content = await diskFile.text();
  return versionedTextFileFromContent(path, content);
}
