export interface FileVersion {
  /** Content hash for optimistic concurrency (SHA-256 hex or equivalent). */
  hash: string;
  /** Optional revision counter within the vault file protocol. */
  revision?: number;
  /** ISO timestamp of last known write. */
  updatedAt?: string;
}

export function createContentHash(content: string): string {
  let hash = 0;
  const text = String(content ?? "");
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) | 0;
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, "0")}-${text.length.toString(16)}`;
}
