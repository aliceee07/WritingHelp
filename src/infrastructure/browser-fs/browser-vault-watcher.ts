import type { VersionedTextFile } from "../../vault/model/versioned-text-file";
import type { VaultOpaqueFile } from "../../vault/model/vault-opaque-file";
import type { VaultWatchEvent } from "../../vault/repository/vault-repository-types";
import { detectVaultWatchEvents, snapshotFromFiles } from "../../vault/sync/vault-watcher";
import type { VaultWatcherSnapshot } from "../../vault/sync/vault-watcher";
import {
  diffInventory,
  inventoryEntryChanged,
  opaqueFileFromInventory,
  readVaultTextFile,
  scanDirectoryInventory,
  shouldReadTextOnOpen,
  type ReadVaultTextOptions,
  type VaultFileInventoryEntry
} from "./vault-file-inventory";

export interface BrowserVaultWatcherCache {
  inventory: Map<string, VaultFileInventoryEntry>;
  textByPath: Map<string, VersionedTextFile>;
  watcherSnapshot: VaultWatcherSnapshot;
}

export function emptyBrowserVaultWatcherCache(): BrowserVaultWatcherCache {
  return {
    inventory: new Map(),
    textByPath: new Map(),
    watcherSnapshot: { hashes: new Map(), paths: new Set(), entityIdByPath: new Map() }
  };
}

export interface IncrementalVaultScanResult {
  inventory: Map<string, VaultFileInventoryEntry>;
  textByPath: Map<string, VersionedTextFile>;
  opaqueFiles: VaultOpaqueFile[];
  textReadPaths: string[];
}

export async function incrementalVaultScan(
  root: FileSystemDirectoryHandle,
  previous: BrowserVaultWatcherCache,
  options: ReadVaultTextOptions = {}
): Promise<IncrementalVaultScanResult> {
  const inventory = await scanDirectoryInventory(root);
  const diff = diffInventory(previous.inventory, inventory);
  const textByPath = new Map(previous.textByPath);
  const textReadPaths: string[] = [];

  for (const path of diff.removed) {
    textByPath.delete(path);
  }

  const pathsToRead = new Set<string>();
  for (const path of [...diff.added, ...diff.changed]) {
    const entry = inventory.get(path);
    if (!entry || !shouldReadTextOnOpen(path, entry.kind)) continue;
    pathsToRead.add(path);
  }

  for (const [path, entry] of inventory) {
    if (!textByPath.has(path) && shouldReadTextOnOpen(path, entry.kind)) {
      pathsToRead.add(path);
    }
  }

  for (const path of pathsToRead) {
    const file = await readVaultTextFile(root, path, options);
    textByPath.set(path, file);
    textReadPaths.push(path);
  }

  const opaqueFiles: VaultOpaqueFile[] = [];
  for (const entry of inventory.values()) {
    if (entry.kind === "opaque") opaqueFiles.push(opaqueFileFromInventory(entry));
  }

  for (const path of [...textByPath.keys()]) {
    const entry = inventory.get(path);
    if (!entry || entry.kind === "opaque") {
      textByPath.delete(path);
    }
  }

  return { inventory, textByPath, opaqueFiles, textReadPaths };
}

export function managedWatchFilesFromTextMap(textByPath: Map<string, VersionedTextFile>): VersionedTextFile[] {
  const manifest = textByPath.get("ActCanvas.md");
  const files: VersionedTextFile[] = manifest ? [manifest] : [];
  for (const [path, file] of textByPath) {
    if (path === "ActCanvas.md") continue;
    files.push(file);
  }
  return files;
}

export function detectManagedWatchEvents(
  previous: VaultWatcherSnapshot,
  managedFiles: VersionedTextFile[]
): VaultWatchEvent[] {
  const current = snapshotFromFiles(managedFiles);
  return detectVaultWatchEvents(previous, current);
}

export function inventoryChanged(
  previous: Map<string, VaultFileInventoryEntry>,
  current: Map<string, VaultFileInventoryEntry>
): boolean {
  if (previous.size !== current.size) return true;
  for (const [path, entry] of current) {
    if (inventoryEntryChanged(previous.get(path), entry)) return true;
  }
  for (const path of previous.keys()) {
    if (!current.has(path)) return true;
  }
  return false;
}
