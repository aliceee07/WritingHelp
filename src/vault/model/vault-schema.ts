/** Vault file protocol version — independent from WorkspaceDocument.schemaVersion. */
export const CURRENT_VAULT_FILE_SCHEMA_VERSION = 1 as const;
export type VaultFileSchemaVersion = typeof CURRENT_VAULT_FILE_SCHEMA_VERSION;

export const VAULT_TYPE_KEY = "actcanvas-type";
export const VAULT_SCHEMA_KEY = "actcanvas-schema";
export const VAULT_ID_KEY = "actcanvas-id";

export type VaultEntityType =
  | "vault"
  | "project"
  | "character"
  | "scene"
  | "narrative-view"
  | "note"
  | "world-overview"
  | "world-era"
  | "world-event"
  | "map"
  | "template";

export const VAULT_ENTITY_TYPES = new Set<VaultEntityType>([
  "vault",
  "project",
  "character",
  "scene",
  "narrative-view",
  "note",
  "world-overview",
  "world-era",
  "world-event",
  "map",
  "template"
]);

export class UnsupportedVaultSchemaError extends Error {
  readonly code = "unsupported-vault-schema" as const;

  constructor(
    readonly sourceVersion: number,
    readonly path?: string
  ) {
    const location = path ? ` (${path})` : "";
    super(
      `Vault 文件协议版本 ${sourceVersion} 高于当前支持的版本 ${CURRENT_VAULT_FILE_SCHEMA_VERSION}${location}`
    );
    this.name = "UnsupportedVaultSchemaError";
  }
}

export function readVaultSchemaVersion(frontmatter: Record<string, unknown>): number {
  const version = frontmatter[VAULT_SCHEMA_KEY];
  return typeof version === "number" && Number.isFinite(version) ? version : 0;
}

export function assertSupportedVaultSchema(
  frontmatter: Record<string, unknown>,
  path?: string
): void {
  const version = readVaultSchemaVersion(frontmatter);
  if (version > CURRENT_VAULT_FILE_SCHEMA_VERSION) {
    throw new UnsupportedVaultSchemaError(version, path);
  }
}
