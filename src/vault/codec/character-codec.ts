import { generateEntityId } from "../../domain/identity";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { CharacterFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

const FIELD_ROLE = "定位";
const FIELD_GOAL = "外在目标";
const FIELD_CONFLICT = "内在冲突";
const FIELD_ARC = "人物弧光";

export function serializeCharacterFile(entity: CharacterFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("character", entity.id, {
    "project-id": entity.projectId,
    short: entity.short,
    color: entity.color
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.name,
    sections: [
      { heading: FIELD_ROLE, content: entity.role },
      { heading: FIELD_GOAL, content: entity.goal },
      { heading: FIELD_CONFLICT, content: entity.conflict },
      { heading: FIELD_ARC, content: entity.arc }
    ],
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseCharacterFile(content: string, path?: string): VaultParseResult<CharacterFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "character") {
    return parseFailure([{ code: "wrong-type", message: `期望 character，实际 ${parsed.type}`, location: { path } }]);
  }

  const body = splitSections(split.body);
  const projectId = readStringField(parsed.fields, "project-id");
  if (!projectId) {
    return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);
  }

  return parseSuccess({
    type: "character",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    name: body.title,
    short: readStringField(parsed.fields, "short"),
    color: readStringField(parsed.fields, "color", "#4e83c7"),
    role: body.sections.find((s) => s.heading === FIELD_ROLE)?.content ?? "",
    goal: body.sections.find((s) => s.heading === FIELD_GOAL)?.content ?? "",
    conflict: body.sections.find((s) => s.heading === FIELD_CONFLICT)?.content ?? "",
    arc: body.sections.find((s) => s.heading === FIELD_ARC)?.content ?? "",
    body: body.userZone
  });
}

export function createCharacterFile(
  partial: Omit<CharacterFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): CharacterFile {
  return {
    type: "character",
    schema: 1,
    extra: partial.extra ?? {},
    ...partial,
    id: partial.id || generateEntityId("character")
  };
}
