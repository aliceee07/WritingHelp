import { generateEntityId } from "../../domain/identity";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { WorldOverviewFile, WorldEraFile, WorldEventFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

export function serializeWorldOverviewFile(entity: WorldOverviewFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("world-overview", entity.id, {
    "project-id": entity.projectId
  }, entity.extra);

  const body = buildMarkdownBody({
    title: "世界观",
    sections: [
      { heading: "概览", content: entity.overview },
      { heading: "历史概述", content: entity.historySummary }
    ],
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseWorldOverviewFile(content: string, path?: string): VaultParseResult<WorldOverviewFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "world-overview") {
    return parseFailure([{ code: "wrong-type", message: `期望 world-overview，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  if (!projectId) return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);

  const body = splitSections(split.body);
  return parseSuccess({
    type: "world-overview",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    overview: body.sections.find((s) => s.heading === "概览")?.content ?? "",
    historySummary: body.sections.find((s) => s.heading === "历史概述")?.content ?? "",
    body: body.userZone
  });
}

export function serializeWorldEraFile(entity: WorldEraFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("world-era", entity.id, {
    "project-id": entity.projectId,
    period: entity.period
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.title,
    sections: [{ heading: "概述", content: entity.summary }],
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseWorldEraFile(content: string, path?: string): VaultParseResult<WorldEraFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "world-era") {
    return parseFailure([{ code: "wrong-type", message: `期望 world-era，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  if (!projectId) return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);

  const body = splitSections(split.body);
  return parseSuccess({
    type: "world-era",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    title: body.title,
    period: readStringField(parsed.fields, "period"),
    summary: body.sections.find((s) => s.heading === "概述")?.content ?? "",
    body: body.userZone
  });
}

export function serializeWorldEventFile(entity: WorldEventFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("world-event", entity.id, {
    "project-id": entity.projectId,
    "era-id": entity.eraId,
    time: entity.time
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.title,
    sections: [{ heading: "描述", content: entity.description }],
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseWorldEventFile(content: string, path?: string): VaultParseResult<WorldEventFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "world-event") {
    return parseFailure([{ code: "wrong-type", message: `期望 world-event，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  const eraId = readStringField(parsed.fields, "era-id");
  if (!projectId) return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);
  if (!eraId) return parseFailure([{ code: "missing-era-id", message: "缺少 era-id", location: { path } }]);

  const body = splitSections(split.body);
  return parseSuccess({
    type: "world-event",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    eraId,
    title: body.title,
    time: readStringField(parsed.fields, "time"),
    description: body.sections.find((s) => s.heading === "描述")?.content ?? "",
    body: body.userZone
  });
}

export function createWorldOverviewFile(
  partial: Omit<WorldOverviewFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): WorldOverviewFile {
  return { type: "world-overview", schema: 1, extra: partial.extra ?? {}, ...partial, id: partial.id || generateEntityId("world") };
}

export function createWorldEraFile(
  partial: Omit<WorldEraFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): WorldEraFile {
  return { type: "world-era", schema: 1, extra: partial.extra ?? {}, ...partial, id: partial.id || generateEntityId("era") };
}

export function createWorldEventFile(
  partial: Omit<WorldEventFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): WorldEventFile {
  return { type: "world-event", schema: 1, extra: partial.extra ?? {}, ...partial, id: partial.id || generateEntityId("event") };
}
