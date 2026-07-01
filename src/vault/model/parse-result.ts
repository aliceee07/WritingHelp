export interface SourceLocation {
  path?: string;
  line?: number;
  column?: number;
  field?: string;
}

export interface VaultParseWarning {
  code: string;
  message: string;
  location?: SourceLocation;
}

export interface VaultParseError {
  code: string;
  message: string;
  location?: SourceLocation;
}

export interface VaultParseResult<T> {
  ok: boolean;
  value?: T;
  warnings: VaultParseWarning[];
  errors: VaultParseError[];
}

export function parseSuccess<T>(
  value: T,
  warnings: VaultParseWarning[] = []
): VaultParseResult<T> {
  return { ok: true, value, warnings, errors: [] };
}

export function parseFailure<T>(
  errors: VaultParseError[],
  warnings: VaultParseWarning[] = []
): VaultParseResult<T> {
  return { ok: false, warnings, errors };
}

export function mergeParseResults<T, U>(
  base: VaultParseResult<T>,
  mapper: (value: T) => VaultParseResult<U>
): VaultParseResult<U> {
  if (!base.ok || base.value === undefined) {
    return { ok: false, warnings: base.warnings, errors: base.errors };
  }
  const next = mapper(base.value);
  return {
    ok: next.ok,
    value: next.value,
    warnings: [...base.warnings, ...next.warnings],
    errors: [...base.errors, ...next.errors]
  };
}
