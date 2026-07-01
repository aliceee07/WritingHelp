/** Paths that must never be managed deletes/updates (user Obsidian + attachments + recovery). */
export function isPreservedVaultPath(path: string): boolean {
  const normalized = path.replace(/\\/g, "/");
  if (normalized === "ActCanvas.md") return false;
  if (normalized.endsWith(".canvas")) return false;
  if (normalized.startsWith(".obsidian/")) return true;
  if (normalized.startsWith("attachments/")) return true;
  if (normalized.startsWith(".actcanvas/")) return true;
  return false;
}

/** Legacy territory prefixes; entity recognition is driven by actcanvas-type + actcanvas-id. */
export function isManagedTerritoryPath(path: string): boolean {
  const normalized = path.replace(/\\/g, "/");
  if (normalized === "ActCanvas.md") return true;
  if (normalized.startsWith("模板/")) return true;
  if (normalized.startsWith("项目/") || normalized.startsWith("游戏/")) return true;
  return false;
}

export function isManagedWatchPath(path: string, knownManagedPaths?: Iterable<string>): boolean {
  if (isPreservedVaultPath(path)) return false;
  const normalized = path.replace(/\\/g, "/");
  if (knownManagedPaths) {
    for (const known of knownManagedPaths) {
      if (known.replace(/\\/g, "/") === normalized) return true;
    }
  }
  if (normalized === "ActCanvas.md" || normalized.endsWith(".canvas")) return true;
  return isManagedTerritoryPath(normalized);
}

export function filterManagedWatchPaths(paths: string[], knownManagedPaths?: Iterable<string>): string[] {
  return paths.filter((path) => isManagedWatchPath(path, knownManagedPaths));
}
