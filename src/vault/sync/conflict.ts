export type VaultConflictKind = "version-mismatch" | "external-dirty" | "parse-invalid" | "semantic-delete";

export interface VaultConflict {
  kind: VaultConflictKind;
  path?: string;
  message: string;
  line?: number;
}

export interface VaultConflictState {
  conflicts: VaultConflict[];
  detectedAt: string;
}

export function createConflictState(conflicts: VaultConflict[]): VaultConflictState {
  return { conflicts, detectedAt: new Date().toISOString() };
}

export function hasActiveConflicts(state: VaultConflictState | null): boolean {
  return Boolean(state?.conflicts.length);
}
