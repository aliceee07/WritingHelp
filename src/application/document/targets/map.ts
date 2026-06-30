import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import type {
  GameMapPoint,
  GameMapPointKind,
  GameProject,
  WorldMap,
  WorkspaceDocument
} from "../../../domain/types";

export interface ParsedMapPointEntry {
  id?: string;
  name: string;
  kind: GameMapPointKind;
  description: string;
  relatedCharacterNames: string[];
  relatedStoryBlockNames: string[];
}

export interface ParsedMapDocument {
  mapName: string;
  points: ParsedMapPointEntry[];
}

export interface MapDocumentContext {
  projectId: string;
  mapId: string;
}

const MAP_TITLE_PREFIX = "地图";
const FIELD_KIND = "类型";
const FIELD_CHARACTERS = "关联角色";
const FIELD_STORY = "关联剧情";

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

const VALID_KINDS = new Set<string>(Object.keys(KIND_LABELS));

function matchField(trimmed: string, label: string): string | null {
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  const colon = rest.match(/^\s*[:：]\s*([\s\S]*)$/);
  return colon ? colon[1] : null;
}

function splitReferenceNames(value: string): string[] {
  return value
    .split(/[、,，]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseKind(value: string): GameMapPointKind | null {
  const trimmed = unescapeDocumentText(value.trim());
  if (VALID_KINDS.has(trimmed)) return trimmed as GameMapPointKind;
  return LABEL_TO_KIND[trimmed] ?? null;
}

function kindLabel(kind: GameMapPointKind): string {
  return KIND_LABELS[kind] ?? kind;
}

function gameProjectById(document: WorkspaceDocument, projectId: string): GameProject {
  const project = document.gameProjects.find((candidate) => candidate.id === projectId);
  if (!project) throw new Error(`游戏项目 ${projectId} 不存在`);
  return project;
}

function worldMapById(project: GameProject, mapId: string): WorldMap {
  const map = project.game.world.maps.find((candidate) => candidate.id === mapId);
  if (!map) throw new Error(`地图 ${mapId} 不存在`);
  return map;
}

const STRUCTURAL_PREFIX = new RegExp(`^(#|${FIELD_KIND}|${FIELD_CHARACTERS}|${FIELD_STORY})`);

function escapeDescriptionLine(line: string): string {
  const escaped = String(line).replaceAll("\\", "\\\\").replaceAll("<!--", "<\\!--");
  return STRUCTURAL_PREFIX.test(escaped) ? `\\${escaped}` : escaped;
}

function serializeDescription(text: string): string[] {
  return String(text)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => escapeDescriptionLine(line));
}

export function serializeMapDocument(project: GameProject, map: WorldMap): string {
  const lines: string[] = [`# ${MAP_TITLE_PREFIX}：${escapeDocumentText(map.name)}`, ""];

  map.points.forEach((point) => {
    lines.push(`## ${escapeDocumentText(point.name)} <!--point:${point.id}-->`);
    lines.push(`${FIELD_KIND}: ${escapeDocumentText(kindLabel(point.kind))}`);

    const characterNames = point.relatedCharacterIds
      .map((id) => project.characters.find((character) => character.id === id)?.name)
      .filter((name): name is string => Boolean(name));
    lines.push(`${FIELD_CHARACTERS}: ${escapeDocumentText(characterNames.join("、"))}`);

    const storyTitles = point.relatedStoryBlockIds
      .map((id) => project.storyBlocks.find((block) => block.id === id)?.title)
      .filter((title): title is string => Boolean(title));
    lines.push(`${FIELD_STORY}: ${escapeDocumentText(storyTitles.join("、"))}`);
    lines.push("");

    if (point.description) {
      serializeDescription(point.description).forEach((descriptionLine) => lines.push(descriptionLine));
    }
    lines.push("");
  });

  return `${lines.join("\n").trim()}\n`;
}

interface WorkingPoint {
  id?: string;
  name: string;
  kind: GameMapPointKind;
  kindSet: boolean;
  relatedCharacterNames: string[];
  relatedStoryBlockNames: string[];
  awaitingDescription: boolean;
  descriptionLines: string[];
}

export function parseMapDocument(markdown: string): {
  doc: ParsedMapDocument;
  issues: DocumentIssue[];
} {
  const issues: DocumentIssue[] = [];
  const doc: ParsedMapDocument = { mapName: "", points: [] };

  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");

  let sawTitle = false;
  let currentPoint: WorkingPoint | null = null;

  const flushPoint = () => {
    if (!currentPoint) return;
    while (currentPoint.descriptionLines.length > 0 && currentPoint.descriptionLines.at(-1) === "") {
      currentPoint.descriptionLines.pop();
    }
    doc.points.push({
      id: currentPoint.id,
      name: currentPoint.name,
      kind: currentPoint.kind,
      description: currentPoint.descriptionLines.join("\n"),
      relatedCharacterNames: currentPoint.relatedCharacterNames,
      relatedStoryBlockNames: currentPoint.relatedStoryBlockNames
    });
    currentPoint = null;
  };

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    const pointHeader = trimmed.match(/^##\s+(.*)$/);
    const mapTitleHeader = !pointHeader ? trimmed.match(/^#\s+(.*)$/) : null;

    if (mapTitleHeader) {
      flushPoint();
      sawTitle = true;
      const titleText = unescapeDocumentText(mapTitleHeader[1].trim());
      const mapMatch = titleText.match(/^地图\s*[:：]\s*(.*)$/);
      if (!mapMatch) {
        issues.push({
          message: `文档标题应以「# ${MAP_TITLE_PREFIX}：名称」开头（当前为「${titleText}」）`,
          line: lineNumber
        });
      } else {
        doc.mapName = unescapeDocumentText(mapMatch[1].trim());
      }
      continue;
    }

    if (pointHeader) {
      flushPoint();
      const headerText = pointHeader[1];
      const marker = headerText.match(/<!--point:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--point:[^>]*-->/, "").trim();
      const pointName = unescapeDocumentText(withoutMarker);
      if (!pointName) {
        issues.push({ message: "地图点小节缺少名称", line: lineNumber });
      }
      const pointId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      currentPoint = {
        id: pointId,
        name: pointName,
        kind: "location",
        kindSet: false,
        relatedCharacterNames: [],
        relatedStoryBlockNames: [],
        awaitingDescription: false,
        descriptionLines: []
      };
      continue;
    }

    if (currentPoint) {
      const kind = matchField(trimmed, FIELD_KIND);
      if (kind !== null) {
        const parsedKind = parseKind(kind);
        if (!parsedKind) {
          issues.push({
            message: `「${FIELD_KIND}」值无效（${unescapeDocumentText(kind.trim())}）`,
            line: lineNumber
          });
        } else {
          currentPoint.kind = parsedKind;
        }
        currentPoint.kindSet = true;
        continue;
      }

      const characters = matchField(trimmed, FIELD_CHARACTERS);
      if (characters !== null) {
        currentPoint.relatedCharacterNames = splitReferenceNames(unescapeDocumentText(characters));
        currentPoint.awaitingDescription = true;
        continue;
      }

      const stories = matchField(trimmed, FIELD_STORY);
      if (stories !== null) {
        currentPoint.relatedStoryBlockNames = splitReferenceNames(unescapeDocumentText(stories));
        currentPoint.awaitingDescription = true;
        continue;
      }

      if (!currentPoint.kindSet && trimmed) {
        issues.push({
          message: `地图点「${currentPoint.name}」缺少「${FIELD_KIND}:」字段行`,
          line: lineNumber
        });
        currentPoint.kindSet = true;
      }

      if (currentPoint.kindSet) {
        if (currentPoint.awaitingDescription && !trimmed) {
          currentPoint.awaitingDescription = false;
          continue;
        }
        currentPoint.awaitingDescription = false;
        currentPoint.descriptionLines.push(unescapeDocumentText(line));
      }
      continue;
    }

    if (trimmed) {
      if (trimmed.startsWith("#")) {
        issues.push({ message: "无法识别的标题层级", line: lineNumber });
      } else {
        issues.push({ message: "正文内容必须在地图点小节（##）内", line: lineNumber });
      }
    }
  }

  flushPoint();

  if (!sawTitle) {
    issues.push({ message: `文档缺少标题（应以 # ${MAP_TITLE_PREFIX}：名称 开头）`, line: 1 });
  }

  return { doc, issues };
}

function resolveCharacterIds(project: GameProject, names: string[]): string[] {
  const nameToId = new Map(project.characters.map((character) => [character.name, character.id]));
  const ids: string[] = [];
  names.forEach((name) => {
    const id = nameToId.get(name);
    if (id && !ids.includes(id)) ids.push(id);
  });
  return ids;
}

function resolveStoryBlockIds(project: GameProject, titles: string[]): string[] {
  const titleToId = new Map(project.storyBlocks.map((block) => [block.title, block.id]));
  const ids: string[] = [];
  titles.forEach((title) => {
    const id = titleToId.get(title);
    if (id && !ids.includes(id)) ids.push(id);
  });
  return ids;
}

function applyMapDocument(
  workspaceDoc: WorkspaceDocument,
  context: MapDocumentContext,
  parsed: ParsedMapDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const project = gameProjectById(workspaceDoc, context.projectId);
  const map = worldMapById(project, context.mapId);
  const pointsById = new Map(map.points.map((point) => [point.id, point]));

  let newPointCounter = 0;
  const nextPoints: GameMapPoint[] = [];

  parsed.points.forEach((entry) => {
    const relatedCharacterIds = resolveCharacterIds(project, entry.relatedCharacterNames);
    const relatedStoryBlockIds = resolveStoryBlockIds(project, entry.relatedStoryBlockNames);
    const existing = entry.id ? pointsById.get(entry.id) : undefined;

    if (existing) {
      nextPoints.push({
        ...existing,
        name: entry.name.trim() || existing.name,
        kind: entry.kind,
        description: entry.description,
        relatedCharacterIds,
        relatedStoryBlockIds
      });
      return;
    }

    const id =
      entry.id ||
      `point-${Date.now().toString(36)}-${(newPointCounter += 1)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
    nextPoints.push({
      id,
      name: entry.name.trim() || "未命名点位",
      x: 0.5,
      y: 0.5,
      kind: entry.kind,
      description: entry.description,
      relatedCharacterIds,
      relatedStoryBlockIds
    });
  });

  map.points = nextPoints;
  const trimmedMapName = parsed.mapName.trim();
  if (trimmedMapName) {
    map.name = trimmedMapName;
  }
  project.updatedAt = now;

  return workspaceDoc;
}

export const mapTarget: DocumentTarget<ParsedMapDocument, MapDocumentContext> = {
  kind: "map",
  serialize(workspaceDoc, context) {
    const project = gameProjectById(workspaceDoc, context.projectId);
    const map = worldMapById(project, context.mapId);
    return serializeMapDocument(project, map);
  },
  parse(markdown, _context?) {
    return parseMapDocument(markdown);
  },
  apply(workspaceDoc, context, doc) {
    return applyMapDocument(workspaceDoc, context, doc);
  }
};

registerDocumentTarget(mapTarget);
