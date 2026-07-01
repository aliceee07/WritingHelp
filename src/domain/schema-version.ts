import type { WorkspaceSchemaVersion } from "./types";

export const CURRENT_WORKSPACE_SCHEMA_VERSION = 8 as const satisfies WorkspaceSchemaVersion;

export class UnsupportedSchemaVersionError extends Error {
  readonly code = "unsupported-schema-version" as const;

  constructor(readonly sourceVersion: number) {
    super(`工作区 schemaVersion ${sourceVersion} 高于当前支持的版本 ${CURRENT_WORKSPACE_SCHEMA_VERSION}`);
    this.name = "UnsupportedSchemaVersionError";
  }
}

export function readSourceSchemaVersion(input: unknown): number {
  if (!input || typeof input !== "object") return 0;
  const version = (input as { schemaVersion?: unknown }).schemaVersion;
  return typeof version === "number" && Number.isFinite(version) ? version : 0;
}

export function assertMigratableSchemaVersion(input: unknown): void {
  const sourceVersion = readSourceSchemaVersion(input);
  if (sourceVersion > CURRENT_WORKSPACE_SCHEMA_VERSION) {
    throw new UnsupportedSchemaVersionError(sourceVersion);
  }
}
