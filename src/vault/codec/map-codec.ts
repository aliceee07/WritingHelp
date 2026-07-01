import { generateEntityId } from "../../domain/identity";
import type { GameMapPoint, GameMapPointKind, GameVectorDrawing } from "../../domain/types";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readNullableString,
  readStringField,
  readStringList,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { MapFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

const KIND_LABELS: Record<GameMapPointKind, string> = {
  region: "区域",
  location: "地点",
  landmark: "地标",
  faction: "势力",
  event: "事件"
};

const LABEL_TO_KIND = Object.fromEntries(
  Object.entries(KIND_LABELS).map(([kind, label]) => [label, kind])
) as Record<string, GameMapPointKind>;

function serializeMapPoint(point: GameMapPoint): string {
  const lines = [
    `- point-id: ${point.id}`,
    `  name: ${point.name}`,
    `  kind: ${KIND_LABELS[point.kind] ?? point.kind}`,
    `  x: ${point.x}`,
    `  y: ${point.y}`,
    `  description: ${point.description.replace(/\n/g, "\\n")}`
  ];
  if (point.linkedMapId) lines.push(`  linked-map-id: ${point.linkedMapId}`);
  if (point.relatedCharacterIds.length) lines.push(`  character-ids: ${point.relatedCharacterIds.join(", ")}`);
  if (point.relatedStoryBlockIds.length) lines.push(`  scene-ids: ${point.relatedStoryBlockIds.join(", ")}`);
  return lines.join("\n");
}

function parseMapPoints(content: string): GameMapPoint[] {
  const points: GameMapPoint[] = [];
  const blocks = content.split(/\n(?=- point-id:)/).filter((block) => block.trim());
  for (const block of blocks) {
    const id = /point-id:\s*(\S+)/.exec(block)?.[1];
    const name = /name:\s*(.*)/.exec(block)?.[1]?.trim() ?? "";
    const kindLabel = /kind:\s*(\S+)/.exec(block)?.[1]?.trim() ?? "";
    const kind = (LABEL_TO_KIND[kindLabel] ?? kindLabel) as GameMapPointKind;
    const x = Number(/x:\s*([\d.]+)/.exec(block)?.[1] ?? 0);
    const y = Number(/y:\s*([\d.]+)/.exec(block)?.[1] ?? 0);
    const description = (/description:\s*(.*)/.exec(block)?.[1] ?? "").replace(/\\n/g, "\n");
    const linkedMapId = /linked-map-id:\s*(\S+)/.exec(block)?.[1];
    const characterRaw = /character-ids:\s*(.*)/.exec(block)?.[1];
    const sceneRaw = /scene-ids:\s*(.*)/.exec(block)?.[1];
    const characterIds = characterRaw
      ? readStringList({ ids: characterRaw.split(/,\s*/).filter(Boolean) }, "ids")
      : [];
    const sceneIds = sceneRaw
      ? readStringList({ ids: sceneRaw.split(/,\s*/).filter(Boolean) }, "ids")
      : [];
    if (id) {
      points.push({
        id,
        name,
        kind,
        x,
        y,
        description,
        linkedMapId,
        relatedCharacterIds: characterIds,
        relatedStoryBlockIds: sceneIds
      });
    }
  }
  return points;
}

export function serializeMapFile(entity: MapFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("map", entity.id, {
    "project-id": entity.projectId,
    "parent-id": entity.parentId,
    level: entity.level,
    ...(entity.timeSlice ? { "time-slice": entity.timeSlice } : {}),
    ...(entity.vectorDrawing ? { "vector-drawing": entity.vectorDrawing } : {})
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.name,
    sections: [
      { heading: "描述", content: entity.description },
      { heading: "地图点", content: entity.points.map(serializeMapPoint).join("\n") }
    ],
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseMapFile(content: string, path?: string): VaultParseResult<MapFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "map") {
    return parseFailure([{ code: "wrong-type", message: `期望 map，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  const level = readStringField(parsed.fields, "level");
  if (!projectId) return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);
  if (level !== "world" && level !== "region" && level !== "local") {
    return parseFailure([{ code: "invalid-map-level", message: "level 必须为 world、region 或 local", location: { path } }]);
  }

  const body = splitSections(split.body);
  const vectorDrawing = parsed.fields["vector-drawing"] as GameVectorDrawing | undefined;

  return parseSuccess({
    type: "map",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    parentId: readNullableString(parsed.fields, "parent-id") ?? null,
    level,
    timeSlice: readStringField(parsed.fields, "time-slice") || undefined,
    name: body.title,
    description: body.sections.find((s) => s.heading === "描述")?.content ?? "",
    vectorDrawing,
    points: parseMapPoints(body.sections.find((s) => s.heading === "地图点")?.content ?? ""),
    body: body.userZone
  });
}

export function createMapFile(
  partial: Omit<MapFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): MapFile {
  return { type: "map", schema: 1, extra: partial.extra ?? {}, ...partial, id: partial.id || generateEntityId("map") };
}
