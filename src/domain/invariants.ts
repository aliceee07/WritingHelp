import type {
  BranchCanvas,
  BranchEdge,
  BranchNode,
  GameProject,
  NarrativeCanvas,
  WorldMap,
  WorkspaceDocument
} from "./types";
import {
  addFieldIssue,
  isRecord,
  validateBoolean,
  validateEmotionValue,
  validateEnumValue,
  validateFiniteNumber,
  validateHexColor,
  validateIntegerInRange,
  validateIsoTimestamp,
  validateNormalizedCoordinate,
  validateOptionalString,
  validateRequiredString,
  validateStringArray
} from "./field-validation";
import { isLegacyReadableEntityId } from "./identity/entity-id";
import { CURRENT_WORKSPACE_SCHEMA_VERSION } from "./schema-version";

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

function addIssue(issues: ValidationIssue[], code: string, path: string, message: string) {
  issues.push({ code, path, message });
}

function validateEntityIdField(
  issues: ValidationIssue[],
  value: unknown,
  path: string
): value is string {
  if (!isLegacyReadableEntityId(value)) {
    addIssue(issues, "invalid-entity-id", path, "ID 格式无效");
    return false;
  }
  return true;
}

function duplicateValues(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

function validateUniqueIds(
  issues: ValidationIssue[],
  items: unknown[],
  path: string
): Set<string> {
  const ids = items.map((item, index) => {
    if (!isRecord(item)) {
      addIssue(issues, "invalid-item", `${path}[${index}]`, "列表项必须是对象");
      return "";
    }
    const id = item.id;
    if (!validateEntityIdField(issues, id, `${path}[${index}].id`)) return "";
    return id;
  });
  ids.forEach((id, index) => {
    if (!id) addIssue(issues, "missing-id", `${path}[${index}].id`, "ID 不能为空");
  });
  for (const duplicate of duplicateValues(ids.filter(Boolean))) {
    addIssue(issues, "duplicate-id", path, `存在重复 ID：${duplicate}`);
  }
  return new Set(ids.filter(Boolean));
}

function hasCycle(nodes: Set<string>, edges: BranchEdge[]): boolean {
  const adjacency = new Map<string, string[]>();
  for (const nodeId of nodes) adjacency.set(nodeId, []);
  for (const edge of edges) {
    if (nodes.has(edge.from) && nodes.has(edge.to)) adjacency.get(edge.from)?.push(edge.to);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (nodeId: string): boolean => {
    if (visiting.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    visiting.add(nodeId);
    for (const target of adjacency.get(nodeId) || []) {
      if (visit(target)) return true;
    }
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  };

  return [...nodes].some(visit);
}

function validateActDefinition(act: unknown, path: string, issues: ValidationIssue[]) {
  if (!isRecord(act)) {
    addIssue(issues, "invalid-act-definition", path, "幕定义必须是对象");
    return;
  }
  validateRequiredString(issues, act.title, `${path}.title`, "幕标题", { allowEmpty: true });
  validateOptionalString(issues, act.subtitle, `${path}.subtitle`, "幕副标题");
  validateOptionalString(issues, act.description, `${path}.description`, "幕职责");
  validateHexColor(issues, act.color, `${path}.color`, "幕颜色");
  validateIntegerInRange(issues, act.capacity, `${path}.capacity`, "幕容量", 1, 999);
}

function validateStoryBlock(block: unknown, path: string, issues: ValidationIssue[]) {
  if (!isRecord(block)) {
    addIssue(issues, "invalid-story-block", path, "剧情块必须是对象");
    return;
  }
  validateRequiredString(issues, block.title, `${path}.title`, "剧情块标题", { allowEmpty: true });
  validateOptionalString(issues, block.summary, `${path}.summary`, "剧情块摘要");
  validateOptionalString(issues, block.theory, `${path}.theory`, "结构节拍");
  validateOptionalString(issues, block.notes, `${path}.notes`, "创作备注");
  validateOptionalString(issues, block.emotionLabel, `${path}.emotionLabel`, "情绪标签", 80);
  validateOptionalString(issues, block.characterDisplay, `${path}.characterDisplay`, "角色展示");
  validateEmotionValue(issues, block.emotion, `${path}.emotion`);
  validateStringArray(issues, block.characters, `${path}.characters`, "角色引用");
}

function validateCharacter(character: unknown, path: string, issues: ValidationIssue[]) {
  if (!isRecord(character)) {
    addIssue(issues, "invalid-character", path, "角色必须是对象");
    return;
  }
  validateRequiredString(issues, character.name, `${path}.name`, "角色名称", { allowEmpty: true });
  validateOptionalString(issues, character.short, `${path}.short`, "角色简称", 8);
  validateHexColor(issues, character.color, `${path}.color`, "角色颜色");
  validateOptionalString(issues, character.role, `${path}.role`, "角色定位");
  validateOptionalString(issues, character.goal, `${path}.goal`, "外在目标");
  validateOptionalString(issues, character.conflict, `${path}.conflict`, "内在冲突");
  validateOptionalString(issues, character.arc, `${path}.arc`, "人物弧光");
}

function validateNote(note: unknown, path: string, issues: ValidationIssue[]) {
  if (!isRecord(note)) {
    addIssue(issues, "invalid-note", path, "笔记必须是对象");
    return;
  }
  validateRequiredString(issues, note.title, `${path}.title`, "笔记标题", { allowEmpty: true });
  validateOptionalString(issues, note.category, `${path}.category`, "笔记分类");
  validateOptionalString(issues, note.content, `${path}.content`, "笔记内容");
  validateBoolean(issues, note.pinned, `${path}.pinned`, "置顶状态");
  validateIsoTimestamp(issues, note.updatedAt, `${path}.updatedAt`, "更新时间");
}

function validateCanvas(
  canvas: NarrativeCanvas,
  path: string,
  storyBlockIds: Set<string>,
  issues: ValidationIssue[]
) {
  if (!Array.isArray(canvas.acts) || canvas.acts.length === 0) {
    addIssue(issues, "missing-acts", `${path}.acts`, "画布至少需要一幕");
    return;
  }
  canvas.acts.forEach((act, actIndex) => validateActDefinition(act, `${path}.acts[${actIndex}]`, issues));
  validateRequiredString(issues, canvas.name, `${path}.name`, "画布名称", { allowEmpty: true });
  validateIsoTimestamp(issues, canvas.createdAt, `${path}.createdAt`, "创建时间");
  validateIsoTimestamp(issues, canvas.updatedAt, `${path}.updatedAt`, "更新时间");

  const maxAct = canvas.acts.length - 1;
  if (canvas.type === "linear") {
    const placements = Array.isArray(canvas.placements) ? canvas.placements : [];
    const validPlacements = placements.filter(isRecord);
    validateUniqueIds(issues, placements, `${path}.placements`);
    for (const duplicate of duplicateValues(validPlacements.map((placement) => String(placement.blockId || "")).filter(Boolean))) {
      addIssue(issues, "duplicate-block-reference", `${path}.placements`, `剧情块 ${duplicate} 被重复引用`);
    }
    for (const [index, placement] of placements.entries()) {
      if (!isRecord(placement)) continue;
      const blockId = typeof placement.blockId === "string" ? placement.blockId : "";
      const act = Number(placement.act);
      if (blockId && !validateEntityIdField(issues, blockId, `${path}.placements[${index}].blockId`)) {
        continue;
      }
      if (!storyBlockIds.has(blockId)) {
        addIssue(
          issues,
          "orphan-block-reference",
          `${path}.placements[${index}].blockId`,
          `剧情块 ${blockId} 不存在`
        );
      }
      if (!Number.isInteger(act) || act < 0 || act > maxAct) {
        addIssue(issues, "invalid-act", `${path}.placements[${index}].act`, "所属幕超出画布范围");
      }
    }
    const sortedOrders = validPlacements.map((placement) => placement.order).sort((a, b) => Number(a) - Number(b));
    sortedOrders.forEach((order, index) => {
      if (Number(order) !== index) {
        addIssue(issues, "invalid-order", `${path}.placements`, "线性画布顺序必须从 0 连续排列");
      }
    });
    return;
  }

  validateBranchCanvas(canvas, path, storyBlockIds, maxAct, issues);
}

function validateBranchCanvas(
  canvas: BranchCanvas,
  path: string,
  storyBlockIds: Set<string>,
  maxAct: number,
  issues: ValidationIssue[]
) {
  const nodes = Array.isArray(canvas.nodes) ? canvas.nodes : [];
  const edges = Array.isArray(canvas.edges) ? canvas.edges : [];
  const validNodes = nodes.filter(isRecord);
  const validEdges = edges.filter(isRecord);
  const nodeIds = validateUniqueIds(issues, nodes, `${path}.nodes`);
  const edgeIds = validateUniqueIds(issues, edges, `${path}.edges`);
  const actBreaks = Array.isArray(canvas.actBreaks) ? canvas.actBreaks : [];

  if (actBreaks.length !== Math.max(0, canvas.acts.length - 1)) {
    addIssue(issues, "invalid-act-breaks", `${path}.actBreaks`, "分支画布的幕分割线数量无效");
  }
  actBreaks.forEach((boundary, index) => {
    if (
      !Number.isInteger(boundary) ||
      boundary < 0 ||
      (index > 0 && boundary < actBreaks[index - 1])
    ) {
      addIssue(issues, "invalid-act-break", `${path}.actBreaks[${index}]`, "幕分割线位置无效");
    }
  });

  for (const duplicate of duplicateValues(validNodes.map((node) => String(node.blockId || "")).filter(Boolean))) {
    addIssue(issues, "duplicate-block-reference", `${path}.nodes`, `剧情块 ${duplicate} 被重复引用`);
  }

  for (const [index, node] of nodes.entries()) {
    if (!isRecord(node)) continue;
    const blockId = typeof node.blockId === "string" ? node.blockId : "";
    const act = Number(node.act);
    const step = Number(node.step);
    const lane = Number(node.lane);
    validateEnumValue(
      issues,
      node.kind,
      `${path}.nodes[${index}].kind`,
      "节点类型",
      ["story", "choice", "merge", "ending"] as const
    );
    if (blockId && !validateEntityIdField(issues, blockId, `${path}.nodes[${index}].blockId`)) {
      continue;
    }
    if (!storyBlockIds.has(blockId)) {
      addIssue(
        issues,
        "orphan-block-reference",
        `${path}.nodes[${index}].blockId`,
        `剧情块 ${blockId} 不存在`
      );
    }
    if (!Number.isInteger(act) || act < 0 || act > maxAct) {
      addIssue(issues, "invalid-act", `${path}.nodes[${index}].act`, "所属幕超出画布范围");
    } else if (actBreaks.length === Math.max(0, canvas.acts.length - 1)) {
      const expectedAct = Math.min(
        maxAct,
        actBreaks.reduce((currentAct, boundary) => currentAct + Number(step >= boundary), 0)
      );
      if (act !== expectedAct) {
        addIssue(
          issues,
          "act-break-mismatch",
          `${path}.nodes[${index}].act`,
          "节点所属幕与幕分割线不一致"
        );
      }
    }
    if (!Number.isInteger(step) || step < 0 || !Number.isInteger(lane) || lane < 0) {
      addIssue(issues, "invalid-position", `${path}.nodes[${index}]`, "节点位置必须是非负整数");
    }
  }

  for (const [index, edge] of edges.entries()) {
    if (!isRecord(edge)) continue;
    const from = typeof edge.from === "string" ? edge.from : "";
    const to = typeof edge.to === "string" ? edge.to : "";
    validateOptionalString(issues, edge.label, `${path}.edges[${index}].label`, "连线标签");
    if (from && !validateEntityIdField(issues, from, `${path}.edges[${index}].from`)) continue;
    if (to && !validateEntityIdField(issues, to, `${path}.edges[${index}].to`)) continue;
    if (!nodeIds.has(from) || !nodeIds.has(to)) {
      addIssue(issues, "orphan-edge", `${path}.edges[${index}]`, "连线引用了不存在的节点");
    }
    if (from && from === to) {
      addIssue(issues, "self-edge", `${path}.edges[${index}]`, "节点不能连接到自身");
    }
  }

  if (hasCycle(nodeIds, validEdges as BranchEdge[])) {
    addIssue(issues, "branch-cycle", `${path}.edges`, "分支画布不能包含环路");
  }

  const routeSelections = canvas.routeSelections || {};
  for (const [sourceId, edgeId] of Object.entries(routeSelections)) {
    if (!validateEntityIdField(issues, sourceId, `${path}.routeSelections.${sourceId}`)) continue;
    if (!validateEntityIdField(issues, edgeId, `${path}.routeSelections.${sourceId}.edgeId`)) continue;
    const edge = validEdges.find((candidate) => candidate.id === edgeId);
    if (!nodeIds.has(sourceId) || !edgeIds.has(edgeId) || edge?.from !== sourceId) {
      addIssue(
        issues,
        "invalid-route-selection",
        `${path}.routeSelections.${sourceId}`,
        "当前路线必须指向该节点真实存在的出边"
      );
    }
  }
}

function validateProjectContent(
  project: unknown,
  path: string,
  issues: ValidationIssue[]
) {
  if (!isRecord(project)) {
    addIssue(issues, "invalid-project", path, "项目必须是对象");
    return;
  }
  const storyBlocks = Array.isArray(project.storyBlocks) ? project.storyBlocks : [];
  const characters = Array.isArray(project.characters) ? project.characters : [];
  const canvases = Array.isArray(project.canvases) ? project.canvases : [];
  const storyBlockIds = validateUniqueIds(issues, storyBlocks, `${path}.storyBlocks`);
  const characterIds = validateUniqueIds(issues, characters, `${path}.characters`);
  const canvasIds = validateUniqueIds(issues, canvases, `${path}.canvases`);
  characters.forEach((character, index) =>
    validateCharacter(character, `${path}.characters[${index}]`, issues)
  );
  validateUniqueIds(issues, Array.isArray(project.notes) ? project.notes : [], `${path}.notes`);
  (Array.isArray(project.notes) ? project.notes : []).forEach((note, index) =>
    validateNote(note, `${path}.notes[${index}]`, issues)
  );

  if (!validateRequiredString(issues, project.name, `${path}.name`, "项目名称", { allowEmpty: true })) {
    // keep validating other fields
  }
  validateOptionalString(issues, project.logline, `${path}.logline`, "项目简介");
  validateIsoTimestamp(issues, project.createdAt, `${path}.createdAt`, "创建时间");
  validateIsoTimestamp(issues, project.updatedAt, `${path}.updatedAt`, "更新时间");

  if (
    project.activeCanvasId !== null &&
    project.activeCanvasId !== undefined &&
    (typeof project.activeCanvasId !== "string" || !canvasIds.has(project.activeCanvasId))
  ) {
    addIssue(issues, "invalid-active-canvas", `${path}.activeCanvasId`, "活动画布不存在");
  }

  storyBlocks.forEach((block, blockIndex) => {
    validateStoryBlock(block, `${path}.storyBlocks[${blockIndex}]`, issues);
    if (!isRecord(block)) return;
    const references = Array.isArray(block.characters) ? block.characters : [];
    for (const characterId of references) {
      if (!validateEntityIdField(issues, characterId, `${path}.storyBlocks[${blockIndex}].characters`)) {
        continue;
      }
      if (!characterIds.has(characterId)) {
        addIssue(
          issues,
          "orphan-character-reference",
          `${path}.storyBlocks[${blockIndex}].characters`,
          `角色 ${characterId} 不存在`
        );
      }
    }
  });

  canvases.forEach((canvas, canvasIndex) => {
    if (!isRecord(canvas)) {
      addIssue(issues, "invalid-canvas", `${path}.canvases[${canvasIndex}]`, "画布必须是对象");
      return;
    }
    if (canvas.type !== "linear" && canvas.type !== "branch") {
      addIssue(issues, "invalid-canvas-type", `${path}.canvases[${canvasIndex}].type`, "画布类型无效");
      return;
    }
    validateCanvas(canvas as unknown as NarrativeCanvas, `${path}.canvases[${canvasIndex}]`, storyBlockIds, issues);
  });
}

function validateProject(project: unknown, path: string, issues: ValidationIssue[]) {
  validateProjectContent(project, path, issues);
}

function expectedParentLevel(level: WorldMap["level"]): WorldMap["level"] | null {
  if (level === "world") return null;
  if (level === "region") return "world";
  return "region";
}

function validateVectorDrawing(
  drawing: unknown,
  path: string,
  issues: ValidationIssue[]
) {
  if (drawing === undefined) return;
  if (!isRecord(drawing)) {
    addIssue(issues, "invalid-vector-drawing", path, "地图矢量绘图必须是对象");
    return;
  }
  const width = Number(drawing.width);
  const height = Number(drawing.height);
  if (!Number.isFinite(width) || width <= 0) {
    addIssue(issues, "invalid-vector-drawing", `${path}.width`, "矢量画布宽度必须大于 0");
  }
  if (!Number.isFinite(height) || height <= 0) {
    addIssue(issues, "invalid-vector-drawing", `${path}.height`, "矢量画布高度必须大于 0");
  }
  const shapes = Array.isArray(drawing.shapes) ? drawing.shapes : [];
  validateUniqueIds(issues, shapes, `${path}.shapes`);
  shapes.forEach((shape, shapeIndex) => {
    if (!isRecord(shape)) return;
    const shapePath = `${path}.shapes[${shapeIndex}]`;
    validateEnumValue(
      issues,
      shape.kind,
      `${shapePath}.kind`,
      "矢量图形类型",
      ["path", "polygon", "marker", "label"] as const
    );
    validateHexColor(issues, shape.color, `${shapePath}.color`, "矢量颜色");
    validateOptionalString(issues, shape.label, `${shapePath}.label`, "矢量标签");
    if (shape.kind === "marker" || shape.kind === "label") {
      validateFiniteNumber(issues, shape.x, `${shapePath}.x`, "矢量横坐标");
      validateFiniteNumber(issues, shape.y, `${shapePath}.y`, "矢量纵坐标");
    }
    if (shape.kind === "label") {
      validateOptionalString(issues, shape.text, `${shapePath}.text`, "矢量文本");
    }
    if (shape.kind === "path" || shape.kind === "polygon") {
      const points = Array.isArray(shape.points) ? shape.points : [];
      points.forEach((point, pointIndex) => {
        if (!isRecord(point)) return;
        validateFiniteNumber(
          issues,
          point.x,
          `${shapePath}.points[${pointIndex}].x`,
          "矢量点横坐标"
        );
        validateFiniteNumber(
          issues,
          point.y,
          `${shapePath}.points[${pointIndex}].y`,
          "矢量点纵坐标"
        );
      });
    }
    if (shape.kind === "polygon") {
      validateOptionalString(issues, shape.fill, `${shapePath}.fill`, "矢量填充");
    }
  });
}

function validateMapPoint(
  point: unknown,
  path: string,
  characterIds: Set<string>,
  storyBlockIds: Set<string>,
  mapIds: Set<string>,
  issues: ValidationIssue[]
) {
  if (!isRecord(point)) {
    addIssue(issues, "invalid-map-point", path, "地图点必须是对象");
    return;
  }
  validateOptionalString(issues, point.name, `${path}.name`, "地图点名称");
  validateOptionalString(issues, point.description, `${path}.description`, "地图点描述");
  validateNormalizedCoordinate(issues, point.x, `${path}.x`, "地图点横坐标");
  validateNormalizedCoordinate(issues, point.y, `${path}.y`, "地图点纵坐标");
  validateEnumValue(
    issues,
    point.kind,
    `${path}.kind`,
    "地图点类型",
    ["region", "location", "landmark", "faction", "event"] as const
  );
  if (
    point.linkedMapId !== undefined &&
    point.linkedMapId !== null &&
    !validateEntityIdField(issues, point.linkedMapId, `${path}.linkedMapId`)
  ) {
    return;
  }
  if (
    point.linkedMapId !== undefined &&
    point.linkedMapId !== null &&
    typeof point.linkedMapId === "string" &&
    !mapIds.has(point.linkedMapId)
  ) {
    addIssue(issues, "orphan-linked-map", `${path}.linkedMapId`, "地图点下钻地图不存在");
  }
  (Array.isArray(point.relatedCharacterIds) ? point.relatedCharacterIds : []).forEach(
    (characterId) => {
      if (typeof characterId !== "string" || !characterIds.has(characterId)) {
        addIssue(issues, "orphan-map-character", `${path}.relatedCharacterIds`, "地图点关联人物不存在");
      }
    }
  );
  (Array.isArray(point.relatedStoryBlockIds) ? point.relatedStoryBlockIds : []).forEach(
    (blockId) => {
      if (typeof blockId !== "string" || !storyBlockIds.has(blockId)) {
        addIssue(issues, "orphan-map-story-block", `${path}.relatedStoryBlockIds`, "地图点关联剧情块不存在");
      }
    }
  );
}

function validateGameProject(project: unknown, path: string, issues: ValidationIssue[]) {
  validateProjectContent(project, path, issues);
  if (!isRecord(project)) return;

  if (!project.game || typeof project.game !== "object") {
    addIssue(issues, "missing-game-module", `${path}.game`, "游戏项目缺少 game 模块");
    return;
  }
  const game = project.game as Partial<GameProject["game"]>;
  const world = game.world;
  if (!world || typeof world !== "object") {
    addIssue(issues, "missing-world-module", `${path}.game.world`, "游戏项目缺少世界观模块");
    return;
  }
  const maps = Array.isArray(world.maps) ? world.maps : [];
  const mapIds = validateUniqueIds(issues, maps, `${path}.game.world.maps`);
  const mapsById = new Map(
    maps
      .filter(isRecord)
      .filter((map) => typeof map.id === "string")
      .map((map) => [map.id, map])
  );
  const characterIds = new Set(
    (Array.isArray(project.characters) ? project.characters : [])
      .filter(isRecord)
      .map((character) => character.id)
      .filter((id): id is string => typeof id === "string")
  );
  const storyBlockIds = new Set(
    (Array.isArray(project.storyBlocks) ? project.storyBlocks : [])
      .filter(isRecord)
      .map((block) => block.id)
      .filter((id): id is string => typeof id === "string")
  );

  if (
    game.activeMapId !== null &&
    game.activeMapId !== undefined &&
    (typeof game.activeMapId !== "string" || !mapIds.has(game.activeMapId))
  ) {
    addIssue(issues, "invalid-active-map", `${path}.game.activeMapId`, "活动地图不存在");
  }

  validateOptionalString(issues, world.overview, `${path}.game.world.overview`, "世界观概览");
  const history = world.history;
  if (!history || typeof history !== "object") {
    addIssue(issues, "missing-world-history", `${path}.game.world.history`, "世界观缺少历史模块");
  } else {
    validateOptionalString(issues, history.summary, `${path}.game.world.history.summary`, "历史摘要");
    const eras = Array.isArray(history.eras) ? history.eras : [];
    validateUniqueIds(issues, eras, `${path}.game.world.history.eras`);
    eras.forEach((era, eraIndex) => {
      const eraPath = `${path}.game.world.history.eras[${eraIndex}]`;
      if (!isRecord(era)) return;
      validateRequiredString(issues, era.title, `${eraPath}.title`, "时代标题", { allowEmpty: true });
      validateOptionalString(issues, era.period, `${eraPath}.period`, "时代时期");
      validateOptionalString(issues, era.summary, `${eraPath}.summary`, "时代概述");
      const events = Array.isArray(era.events) ? era.events : [];
      validateUniqueIds(issues, events, `${eraPath}.events`);
      events.forEach((event, eventIndex) => {
        const eventPath = `${eraPath}.events[${eventIndex}]`;
        if (!isRecord(event)) return;
        validateRequiredString(issues, event.title, `${eventPath}.title`, "事件标题", {
          allowEmpty: true
        });
        validateOptionalString(issues, event.time, `${eventPath}.time`, "事件时间");
        validateOptionalString(issues, event.description, `${eventPath}.description`, "事件描述");
      });
    });
  }

  maps.forEach((map, mapIndex) => {
    const mapPath = `${path}.game.world.maps[${mapIndex}]`;
    if (!isRecord(map)) return;
    validateRequiredString(issues, map.name, `${mapPath}.name`, "地图名称", { allowEmpty: true });
    validateOptionalString(issues, map.description, `${mapPath}.description`, "地图描述");
    validateOptionalString(issues, map.timeSlice, `${mapPath}.timeSlice`, "地图时间切片");
    if (!["world", "region", "local"].includes(String(map.level))) {
      addIssue(issues, "invalid-map-level", `${mapPath}.level`, "地图层级无效");
    }
    const parentLevel = expectedParentLevel(map.level as WorldMap["level"]);
    if (parentLevel === null) {
      if (map.parentId !== null) {
        addIssue(issues, "invalid-map-parent", `${mapPath}.parentId`, "世界地图不能有父地图");
      }
    } else {
      const parent = typeof map.parentId === "string" ? mapsById.get(map.parentId) : null;
      if (!parent || parent.level !== parentLevel) {
        addIssue(issues, "invalid-map-parent", `${mapPath}.parentId`, "地图父级层级不合法");
      }
    }
    if ("referenceAssetId" in map || "referenceUrl" in map) {
      addIssue(issues, "map-image-reference-forbidden", mapPath, "地图不能保存图片或外部图片引用");
    }
    validateVectorDrawing(map.vectorDrawing, `${mapPath}.vectorDrawing`, issues);
    const points = Array.isArray(map.points) ? map.points : [];
    validateUniqueIds(issues, points, `${mapPath}.points`);
    points.forEach((point, pointIndex) =>
      validateMapPoint(
        point,
        `${mapPath}.points[${pointIndex}]`,
        characterIds,
        storyBlockIds,
        mapIds,
        issues
      )
    );
  });
}

export function validateWorkspaceDocument(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!input || typeof input !== "object") {
    return {
      valid: false,
      issues: [{ code: "invalid-workspace", path: "", message: "工作区必须是对象" }]
    };
  }

  const document = input as WorkspaceDocument;
  if (document.schemaVersion !== CURRENT_WORKSPACE_SCHEMA_VERSION) {
    addIssue(issues, "unsupported-schema-version", "schemaVersion", "工作区 schemaVersion 不受支持");
  }
  if (!validateIntegerInRange(issues, document.revision, "revision", "修订号", 0, Number.MAX_SAFE_INTEGER)) {
    // keep validating
  }
  if (!Array.isArray(document.projects)) {
    return {
      valid: false,
      issues: [{ code: "missing-projects", path: "projects", message: "工作区缺少 projects 数组" }]
    };
  }

  const projectIds = validateUniqueIds(issues, document.projects, "projects");
  if (document.activeProjectId !== null && !projectIds.has(document.activeProjectId)) {
    addIssue(issues, "invalid-active-project", "activeProjectId", "活动作品不存在");
  }
  document.projects.forEach((project, index) => validateProject(project, `projects[${index}]`, issues));
  if (!Array.isArray(document.gameProjects)) {
    addIssue(issues, "missing-game-projects", "gameProjects", "工作区缺少 gameProjects 数组");
    return { valid: issues.length === 0, issues };
  }
  if (document.activeGameProjectId === undefined) {
    addIssue(
      issues,
      "missing-active-game-project",
      "activeGameProjectId",
      "工作区缺少 activeGameProjectId"
    );
  }
  const gameProjects = document.gameProjects;
  const gameProjectIds = validateUniqueIds(issues, gameProjects, "gameProjects");
  if (
    document.activeGameProjectId !== undefined &&
    document.activeGameProjectId !== null &&
    !gameProjectIds.has(document.activeGameProjectId)
  ) {
    addIssue(issues, "invalid-active-game-project", "activeGameProjectId", "活动游戏项目不存在");
  }
  gameProjects.forEach((project, index) =>
    validateGameProject(project, `gameProjects[${index}]`, issues)
  );
  if (document.templates !== undefined && !Array.isArray(document.templates)) {
    addIssue(issues, "invalid-templates", "templates", "模板库必须是数组");
  }
  if (Array.isArray(document.templates)) {
    const templateIds = validateUniqueIds(issues, document.templates, "templates");
    document.templates.forEach((template, index) => {
      if (!isRecord(template)) return;
      if (typeof template.name !== "string" || !template.name.trim()) {
        addIssue(issues, "invalid-template-name", `templates[${index}].name`, "模板名称不能为空");
      }
      if (typeof template.summary !== "string" || typeof template.content !== "string") {
        addIssue(issues, "invalid-template-content", `templates[${index}]`, "模板内容必须是文本");
      }
      if (template.preset !== undefined && template.preset !== "western-history") {
        addIssue(issues, "invalid-template-preset", `templates[${index}].preset`, "模板预设无效");
      }
    });
    if (
      document.activeTemplateId !== undefined &&
      document.activeTemplateId !== null &&
      (typeof document.activeTemplateId !== "string" || !templateIds.has(document.activeTemplateId))
    ) {
      addIssue(issues, "invalid-active-template", "activeTemplateId", "活动模板不存在");
    }
  }
  return { valid: issues.length === 0, issues };
}
