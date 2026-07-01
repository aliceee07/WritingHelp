import type { ValidationIssue } from "./invariants";

export const EMOTION_MIN = -5;
export const EMOTION_MAX = 5;

export function addFieldIssue(
  issues: ValidationIssue[],
  code: string,
  path: string,
  message: string
): void {
  issues.push({ code, path, message });
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function validateRequiredString(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string,
  options: { allowEmpty?: boolean; maxLength?: number } = {}
): value is string {
  if (typeof value !== "string") {
    addFieldIssue(issues, "invalid-field-type", path, `${label} 必须是字符串`);
    return false;
  }
  if (!options.allowEmpty && !value.trim()) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 不能为空`);
    return false;
  }
  if (options.maxLength !== undefined && value.length > options.maxLength) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 过长`);
    return false;
  }
  return true;
}

export function validateOptionalString(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string,
  maxLength?: number
): value is string | undefined {
  if (value === undefined) return true;
  return validateRequiredString(issues, value, path, label, { allowEmpty: true, maxLength });
}

export function validateFiniteNumber(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string
): value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    addFieldIssue(issues, "invalid-field-type", path, `${label} 必须是有限数字`);
    return false;
  }
  return true;
}

export function validateIntegerInRange(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string,
  min: number,
  max: number
): value is number {
  if (!validateFiniteNumber(issues, value, path, label)) return false;
  if (!Number.isInteger(value)) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 必须是整数`);
    return false;
  }
  if (value < min || value > max) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 必须在 ${min} 到 ${max} 之间`);
    return false;
  }
  return true;
}

export function validateNormalizedCoordinate(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string
): value is number {
  if (!validateFiniteNumber(issues, value, path, label)) return false;
  if (value < 0 || value > 1) {
    addFieldIssue(issues, "invalid-map-point-coordinate", path, `${label} 必须在 0 到 1 之间`);
    return false;
  }
  return true;
}

export function validateEnumValue<T extends string>(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string,
  allowed: readonly T[]
): value is T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 无效`);
    return false;
  }
  return true;
}

export function validateBoolean(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string
): value is boolean {
  if (typeof value !== "boolean") {
    addFieldIssue(issues, "invalid-field-type", path, `${label} 必须是布尔值`);
    return false;
  }
  return true;
}

export function validateIsoTimestamp(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string
): value is string {
  if (!validateRequiredString(issues, value, path, label, { allowEmpty: false })) return false;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 必须是有效 ISO 时间`);
    return false;
  }
  return true;
}

export function validateHexColor(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string
): value is string {
  if (!validateRequiredString(issues, value, path, label, { allowEmpty: false })) return false;
  if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) {
    addFieldIssue(issues, "invalid-field-value", path, `${label} 必须是十六进制颜色`);
    return false;
  }
  return true;
}

export function validateEmotionValue(
  issues: ValidationIssue[],
  value: unknown,
  path: string
): value is number {
  return validateIntegerInRange(issues, value, path, "情绪值", EMOTION_MIN, EMOTION_MAX);
}

export function validateStringArray(
  issues: ValidationIssue[],
  value: unknown,
  path: string,
  label: string
): value is string[] {
  if (!Array.isArray(value)) {
    addFieldIssue(issues, "invalid-field-type", path, `${label} 必须是字符串数组`);
    return false;
  }
  value.forEach((entry, index) => {
    if (typeof entry !== "string") {
      addFieldIssue(issues, "invalid-field-type", `${path}[${index}]`, `${label} 项必须是字符串`);
    }
  });
  return issues.every((issue) => !issue.path.startsWith(`${path}[`));
}
