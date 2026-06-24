import type {
  BranchCanvas,
  BranchEdge,
  GameProject,
  NarrativeCanvas,
  WorldMap,
  WorkspaceDocument
} from "./types";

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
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
    return typeof item.id === "string" ? item.id : "";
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
  validateUniqueIds(issues, Array.isArray(project.notes) ? project.notes : [], `${path}.notes`);

  if (
    project.activeCanvasId !== null &&
    project.activeCanvasId !== undefined &&
    (typeof project.activeCanvasId !== "string" || !canvasIds.has(project.activeCanvasId))
  ) {
    addIssue(issues, "invalid-active-canvas", `${path}.activeCanvasId`, "活动画布不存在");
  }

  storyBlocks.forEach((block, blockIndex) => {
    if (!isRecord(block)) return;
    const references = Array.isArray(block.characters) ? block.characters : [];
    for (const characterId of references) {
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
    if (
      typeof shape.kind !== "string" ||
      !["path", "polygon", "marker", "label"].includes(shape.kind)
    ) {
      addIssue(
        issues,
        "invalid-vector-shape",
        `${path}.shapes[${shapeIndex}].kind`,
        "矢量图形类型无效"
      );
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
  const x = Number(point.x);
  const y = Number(point.y);
  if (!Number.isFinite(x) || x < 0 || x > 1) {
    addIssue(issues, "invalid-map-point-coordinate", `${path}.x`, "地图点横坐标必须在 0 到 1 之间");
  }
  if (!Number.isFinite(y) || y < 0 || y > 1) {
    addIssue(issues, "invalid-map-point-coordinate", `${path}.y`, "地图点纵坐标必须在 0 到 1 之间");
  }
  if (
    typeof point.kind !== "string" ||
    !["region", "location", "landmark", "faction", "event"].includes(point.kind)
  ) {
    addIssue(issues, "invalid-map-point-kind", `${path}.kind`, "地图点类型无效");
  }
  if (
    point.linkedMapId !== undefined &&
    (typeof point.linkedMapId !== "string" || !mapIds.has(point.linkedMapId))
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

  maps.forEach((map, mapIndex) => {
    const mapPath = `${path}.game.world.maps[${mapIndex}]`;
    if (!isRecord(map)) return;
    if (!["world", "region", "local"].includes(map.level)) {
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
  if (document.schemaVersion !== 8) {
    addIssue(issues, "unsupported-schema-version", "schemaVersion", "工作区 schemaVersion 不受支持");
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
