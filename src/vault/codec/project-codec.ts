import { generateEntityId } from "../../domain/identity";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readNullableString,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { ProjectFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

export function serializeProjectFile(entity: ProjectFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("project", entity.id, {
    "project-kind": entity.projectKind,
    status: entity.status ?? "active",
    "created-at": entity.createdAt,
    "updated-at": entity.updatedAt,
    ...(entity.contentRevision ? { "content-revision": entity.contentRevision } : {}),
    ...(entity.activeCanvasId !== undefined ? { "active-canvas-id": entity.activeCanvasId } : {}),
    ...(entity.activeMapId !== undefined ? { "active-map-id": entity.activeMapId } : {})
  }, entity.extra);

  const navSections = [
    { heading: "角色", content: "[角色](角色/)" },
    { heading: "场景", content: "[场景](场景/)" },
    { heading: "画布", content: "[画布](画布/)" },
    { heading: "笔记", content: "[笔记](笔记/)" }
  ];
  if (entity.projectKind === "game") {
    navSections.push(
      { heading: "世界观", content: "[世界观](世界观/)" },
      { heading: "地图", content: "[地图](地图/)" }
    );
  }

  const body = buildMarkdownBody({
    title: entity.name,
    blockquote: entity.logline,
    sections: navSections,
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseProjectFile(content: string, path?: string): VaultParseResult<ProjectFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "project") {
    return parseFailure([{ code: "wrong-type", message: `期望 project，实际 ${parsed.type}`, location: { path } }]);
  }

  const body = splitSections(split.body);
  const kind = readStringField(parsed.fields, "project-kind");
  if (kind !== "drama" && kind !== "game") {
    return parseFailure([{ code: "invalid-project-kind", message: "project-kind 必须为 drama 或 game", location: { path } }]);
  }

  const loglineMatch = split.body.match(/^#[^\n]+\n\n(?:>\s?.+\n)+/m);
  let logline = "";
  if (loglineMatch) {
    logline = loglineMatch[0]
      .split("\n")
      .slice(2)
      .map((line) => line.replace(/^>\s?/, ""))
      .join("\n")
      .trim();
  }

  return parseSuccess({
    type: "project",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectKind: kind,
    status: readStringField(parsed.fields, "status", "active"),
    name: body.title,
    logline: logline || readStringField(parsed.fields, "logline"),
    createdAt: readStringField(parsed.fields, "created-at"),
    updatedAt: readStringField(parsed.fields, "updated-at"),
    contentRevision: readStringField(parsed.fields, "content-revision") || undefined,
    activeCanvasId: readNullableString(parsed.fields, "active-canvas-id") ?? null,
    activeMapId: readNullableString(parsed.fields, "active-map-id") ?? null,
    body: body.userZone
  });
}

export function createProjectFile(
  partial: Omit<ProjectFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): ProjectFile {
  return {
    type: "project",
    schema: 1,
    extra: partial.extra ?? {},
    ...partial,
    id: partial.id || generateEntityId("project")
  };
}
