import { generateEntityId } from "../../domain/identity";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readBooleanField,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { NoteFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

export function serializeNoteFile(entity: NoteFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("note", entity.id, {
    "project-id": entity.projectId,
    category: entity.category,
    pinned: entity.pinned,
    "updated-at": entity.updatedAt
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.title,
    preamble: entity.category ? `分类: ${entity.category}` : undefined,
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseNoteFile(content: string, path?: string): VaultParseResult<NoteFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "note") {
    return parseFailure([{ code: "wrong-type", message: `期望 note，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  if (!projectId) return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);

  const body = splitSections(split.body);
  const contentBody = body.userZone || body.preamble;

  return parseSuccess({
    type: "note",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    title: body.title,
    category: readStringField(parsed.fields, "category"),
    pinned: readBooleanField(parsed.fields, "pinned"),
    updatedAt: readStringField(parsed.fields, "updated-at"),
    body: contentBody
  });
}

export function createNoteFile(
  partial: Omit<NoteFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): NoteFile {
  return {
    type: "note",
    schema: 1,
    extra: partial.extra ?? {},
    ...partial,
    id: partial.id || generateEntityId("note")
  };
}
