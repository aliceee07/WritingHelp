import type { VaultPath } from "./vault-path";
import type { VaultEntityType } from "./vault-schema";
import type { FileVersion } from "./file-version";

export interface VaultEntry {
  path: VaultPath;
  entityType?: VaultEntityType;
  entityId?: string;
  version?: FileVersion;
  isDirectory: boolean;
}
