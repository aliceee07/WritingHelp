import { generateEntityId } from "../../domain/identity";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { TemplateFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

export function serializeTemplateFile(entity: TemplateFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("template", entity.id, {
    summary: entity.summary,
    "created-at": entity.createdAt,
    "updated-at": entity.updatedAt,
    ...(entity.preset ? { preset: entity.preset } : {})
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.name,
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseTemplateFile(content: string, path?: string): VaultParseResult<TemplateFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "template") {
    return parseFailure([{ code: "wrong-type", message: `期望 template，实际 ${parsed.type}`, location: { path } }]);
  }

  const body = splitSections(split.body);
  return parseSuccess({
    type: "template",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    name: body.title,
    summary: readStringField(parsed.fields, "summary"),
    preset: readStringField(parsed.fields, "preset") || undefined,
    createdAt: readStringField(parsed.fields, "created-at"),
    updatedAt: readStringField(parsed.fields, "updated-at"),
    body: body.userZone
  });
}

export function createTemplateFile(
  partial: Omit<TemplateFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): TemplateFile {
  return { type: "template", schema: 1, extra: partial.extra ?? {}, ...partial, id: partial.id || generateEntityId("template") };
}
