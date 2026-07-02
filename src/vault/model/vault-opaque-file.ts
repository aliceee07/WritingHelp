import type { VaultPath } from "./vault-path";
import type { FileVersion } from "./file-version";

/** Metadata-only representation for binary or non-text vault files. */
export interface VaultOpaqueFile {
  path: VaultPath;
  byteLength: number;
  lastModified: number;
  mediaType: string;
  version: FileVersion;
}
