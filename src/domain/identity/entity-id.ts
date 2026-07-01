import type { ValidationIssue, ValidationResult } from "../invariants";

export const ENTITY_ID_MAX_LENGTH = 128;
export const LEGACY_ENTITY_ID_MAX_LENGTH = 256;

/** New and externally supplied IDs must match this pattern. */
export const SECURE_ENTITY_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;

const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const DANGEROUS_ID_PATTERN = /["'<>\\/\s]/;

function issue(path: string, message: string, code = "invalid-entity-id"): ValidationIssue {
  return { code, path, message };
}

export function isLegacyReadableEntityId(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed !== value) return false;
  if (trimmed.length > LEGACY_ENTITY_ID_MAX_LENGTH) return false;
  if (CONTROL_CHAR_PATTERN.test(trimmed)) return false;
  return true;
}

export function isSecureEntityId(value: unknown): value is string {
  return typeof value === "string" && SECURE_ENTITY_ID_PATTERN.test(value);
}

export function containsDangerousIdCharacters(value: string): boolean {
  return DANGEROUS_ID_PATTERN.test(value) || CONTROL_CHAR_PATTERN.test(value);
}

export function validateEntityId(
  value: unknown,
  path: string,
  mode: "legacy-read" | "strict"
): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (typeof value !== "string") {
    issues.push(issue(path, "ID 必须是字符串"));
    return { valid: false, issues };
  }
  if (!value.trim()) {
    issues.push(issue(path, "ID 不能为空"));
    return { valid: false, issues };
  }
  if (value !== value.trim()) {
    issues.push(issue(path, "ID 首尾不能包含空白"));
    return { valid: false, issues };
  }
  if (CONTROL_CHAR_PATTERN.test(value)) {
    issues.push(issue(path, "ID 不能包含控制字符"));
    return { valid: false, issues };
  }
  if (mode === "legacy-read") {
    if (value.length > LEGACY_ENTITY_ID_MAX_LENGTH) {
      issues.push(issue(path, `ID 长度不能超过 ${LEGACY_ENTITY_ID_MAX_LENGTH}`));
    }
    return { valid: issues.length === 0, issues };
  }
  if (!isSecureEntityId(value)) {
    issues.push(
      issue(
        path,
        "外部 ID 只能包含字母、数字、下划线和连字符，且必须以字母或数字开头"
      )
    );
  }
  return { valid: issues.length === 0, issues };
}

export function assertSecureEntityId(value: unknown, label = "ID"): string {
  const result = validateEntityId(value, label, "strict");
  if (!result.valid) {
    throw new Error(result.issues.map((item) => item.message).join("；"));
  }
  return value as string;
}

export function generateEntityId(prefix = "id"): string {
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replaceAll("-", "").slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  const candidate = `${prefix}-${suffix}`;
  return candidate.length <= ENTITY_ID_MAX_LENGTH
    ? candidate
    : candidate.slice(0, ENTITY_ID_MAX_LENGTH);
}
