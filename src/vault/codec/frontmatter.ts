import { parseDocument, stringify } from "yaml";
import {
  CURRENT_VAULT_FILE_SCHEMA_VERSION,
  VAULT_ID_KEY,
  VAULT_SCHEMA_KEY,
  VAULT_TYPE_KEY,
  assertSupportedVaultSchema
} from "../model/vault-schema";
import type { VaultParseError } from "../model/parse-result";
import { validateEntityId } from "../../domain/identity";

const MANAGED_FRONTMATTER_KEYS = new Set([
  VAULT_TYPE_KEY,
  VAULT_SCHEMA_KEY,
  VAULT_ID_KEY
]);

export interface SplitMarkdownFile {
  frontmatter: Record<string, unknown>;
  body: string;
  lineEnding: "lf" | "crlf";
}

export interface ParsedFrontmatter {
  type: string;
  schema: number;
  id: string;
  fields: Record<string, unknown>;
  extra: Record<string, unknown>;
}

export function splitMarkdownFile(content: string): SplitMarkdownFile {
  const lineEnding = content.includes("\r\n") ? "crlf" : "lf";
  const normalized = String(content ?? "").replace(/\r\n?/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { frontmatter: {}, body: normalized, lineEnding };
  }
  const end = normalized.indexOf("\n---\n", 4);
  if (end === -1) {
    return { frontmatter: {}, body: normalized, lineEnding };
  }
  const yamlText = normalized.slice(4, end);
  const body = normalized.slice(end + 5);
  let frontmatter: Record<string, unknown> = {};
  try {
    const doc = parseDocument(yamlText);
    frontmatter = (doc.toJSON() as Record<string, unknown>) ?? {};
  } catch {
    frontmatter = {};
  }
  return { frontmatter, body, lineEnding };
}

export function joinMarkdownFile(
  frontmatter: Record<string, unknown>,
  body: string,
  lineEnding: "lf" | "crlf" = "lf"
): string {
  const ordered = orderFrontmatter(frontmatter);
  const yamlText = stringify(ordered, { lineWidth: 0 }).trimEnd();
  const lfBody = String(body ?? "").replace(/\r\n?/g, "\n");
  const normalizedBody = lfBody.startsWith("\n") ? lfBody : lfBody ? `\n${lfBody}` : "\n";
  const joined = `---\n${yamlText}\n---${normalizedBody.endsWith("\n") ? normalizedBody : `${normalizedBody}\n`}`;
  return lineEnding === "crlf" ? joined.replace(/\n/g, "\r\n") : joined;
}

function orderFrontmatter(frontmatter: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of [VAULT_TYPE_KEY, VAULT_SCHEMA_KEY, VAULT_ID_KEY]) {
    if (key in frontmatter) result[key] = frontmatter[key];
  }
  const keys = Object.keys(frontmatter).sort();
  for (const key of keys) {
    if (!MANAGED_FRONTMATTER_KEYS.has(key)) {
      result[key] = frontmatter[key];
    }
  }
  return result;
}

export function parseFrontmatter(
  raw: Record<string, unknown>,
  path?: string
): { parsed?: ParsedFrontmatter; errors: VaultParseError[] } {
  const errors: VaultParseError[] = [];
  assertSupportedVaultSchema(raw, path);

  const type = raw[VAULT_TYPE_KEY];
  const schema = raw[VAULT_SCHEMA_KEY];
  const id = raw[VAULT_ID_KEY];

  if (typeof type !== "string" || !type.trim()) {
    errors.push({ code: "missing-type", message: "缺少 actcanvas-type", location: { path, field: VAULT_TYPE_KEY } });
  }
  if (schema !== CURRENT_VAULT_FILE_SCHEMA_VERSION) {
    errors.push({
      code: "invalid-schema",
      message: `actcanvas-schema 必须为 ${CURRENT_VAULT_FILE_SCHEMA_VERSION}`,
      location: { path, field: VAULT_SCHEMA_KEY }
    });
  }
  const idResult = validateEntityId(id, VAULT_ID_KEY, "strict");
  if (!idResult.valid) {
    errors.push({
      code: "invalid-id",
      message: idResult.issues.map((item) => item.message).join("；"),
      location: { path, field: VAULT_ID_KEY }
    });
  }
  if (errors.length > 0) return { errors };

  const extra: Record<string, unknown> = {};
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (MANAGED_FRONTMATTER_KEYS.has(key)) continue;
    fields[key] = value;
    extra[key] = value;
  }

  return {
    parsed: {
      type: type as string,
      schema: schema as number,
      id: id as string,
      fields,
      extra
    },
    errors
  };
}

export function buildFrontmatter(
  type: string,
  id: string,
  fields: Record<string, unknown>,
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  const merged: Record<string, unknown> = {
    [VAULT_TYPE_KEY]: type,
    [VAULT_SCHEMA_KEY]: CURRENT_VAULT_FILE_SCHEMA_VERSION,
    [VAULT_ID_KEY]: id,
    ...extra,
    ...fields
  };
  for (const key of Object.keys(extra)) {
    if (!(key in fields)) merged[key] = extra[key];
  }
  return merged;
}

export function readStringField(fields: Record<string, unknown>, key: string, fallback = ""): string {
  const value = fields[key];
  return typeof value === "string" ? value : fallback;
}

export function readNumberField(fields: Record<string, unknown>, key: string): number | undefined {
  const value = fields[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function readBooleanField(fields: Record<string, unknown>, key: string, fallback = false): boolean {
  const value = fields[key];
  return typeof value === "boolean" ? value : fallback;
}

export function readStringList(fields: Record<string, unknown>, key: string): string[] {
  const value = fields[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function readNullableString(fields: Record<string, unknown>, key: string): string | null | undefined {
  const value = fields[key];
  if (value === null) return null;
  return typeof value === "string" ? value : undefined;
}
