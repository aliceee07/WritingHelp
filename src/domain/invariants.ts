import type {
  BranchCanvas,
  BranchEdge,
  GameProject,
  GameMapPoint,
  NarrativeCanvas,
  Project,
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
  items: Array<{ id?: unknown }>,
  path: string
): Set<string> {
  const ids = items.map((item) => (typeof item.id === "string" ? item.id : ""));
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
    validateUniqueIds(issues, placements, `${path}.placements`);
    for (const duplicate of duplicateValues(placements.map((placement) => placement.blockId))) {
      addIssue(issues, "duplicate-block-reference", `${path}.placements`, `剧情块 ${duplicate} 被重复引用`);
    }
    for (const [index, placement] of placements.entries()) {
      if (!storyBlockIds.has(placement.blockId)) {
        addIssue(
          issues,
          "orphan-block-reference",
          `${path}.placements[${index}].blockId`,
          `剧情块 ${placement.blockId} 不存在`
        );
      }
      if (!Number.isInteger(placement.act) || placement.act < 0 || placement.act > maxAct) {
        addIssue(issues, "invalid-act", `${path}.placements[${index}].act`, "所属幕超出画布范围");
      }
    }
    const sortedOrders = placements.map((placement) => placement.order).sort((a, b) => a - b);
    sortedOrders.forEach((order, index) => {
      if (order !== index) {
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

  for (const duplicate of duplicateValues(nodes.map((node) => node.blockId))) {
    addIssue(issues, "duplicate-block-reference", `${path}.nodes`, `剧情块 ${duplicate} 被重复引用`);
  }

  for (const [index, node] of nodes.entries()) {
    if (!storyBlockIds.has(node.blockId)) {
      addIssue(
        issues,
        "orphan-block-reference",
        `${path}.nodes[${index}].blockId`,
        `剧情块 ${node.blockId} 不存在`
      );
    }
    if (!Number.isInteger(node.act) || node.act < 0 || node.act > maxAct) {
      addIssue(issues, "invalid-act", `${path}.nodes[${index}].act`, "所属幕超出画布范围");
    } else if (actBreaks.length === Math.max(0, canvas.acts.length - 1)) {
      const expectedAct = Math.min(
        maxAct,
        actBreaks.reduce((act, boundary) => act + Number(node.step >= boundary), 0)
      );
      if (node.act !== expectedAct) {
        addIssue(
          issues,
          "act-break-mismatch",
          `${path}.nodes[${index}].act`,
          "节点所属幕与幕分割线不一致"
        );
      }
    }
    if (!Number.isInteger(node.step) || node.step < 0 || !Number.isInteger(node.lane) || node.lane < 0) {
      addIssue(issues, "invalid-position", `${path}.nodes[${index}]`, "节点位置必须是非负整数");
    }
  }

  for (const [index, edge] of edges.entries()) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
      addIssue(issues, "orphan-edge", `${path}.edges[${index}]`, "连线引用了不存在的节点");
    }
    if (edge.from === edge.to) {
      addIssue(issues, "self-edge", `${path}.edges[${index}]`, "节点不能连接到自身");
    }
  }

  if (hasCycle(nodeIds, edges)) {
    addIssue(issues, "branch-cycle", `${path}.edges`, "分支画布不能包含环路");
  }

  const routeSelections = canvas.routeSelections || {};
  for (const [sourceId, edgeId] of Object.entries(routeSelections)) {
    const edge = edges.find((candidate) => candidate.id === edgeId);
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
  project: Project | GameProject,
  path: string,
  issues: ValidationIssue[]
) {
  const storyBlocks = Array.isArray(project.storyBlocks) ? project.storyBlocks : [];
  const characters = Array.isArray(project.characters) ? project.characters : [];
  const canvases = Array.isArray(project.canvases) ? project.canvases : [];
  const storyBlockIds = validateUniqueIds(issues, storyBlocks, `${path}.storyBlocks`);
  const characterIds = validateUniqueIds(issues, characters, `${path}.characters`);
  const canvasIds = validateUniqueIds(issues, canvases, `${path}.canvases`);
  validateUniqueIds(issues, Array.isArray(project.notes) ? project.notes : [], `${path}.notes`);

  if (project.activeCanvasId !== null && !canvasIds.has(project.activeCanvasId)) {
    addIssue(issues, "invalid-active-canvas", `${path}.activeCanvasId`, "活动画布不存在");
  }

  storyBlocks.forEach((block, blockIndex) => {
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
    if (canvas.type !== "linear" && canvas.type !== "branch") {
      addIssue(issues, "invalid-canvas-type", `${path}.canvases[${canvasIndex}].type`, "画布类型无效");
      return;
    }
    validateCanvas(canvas, `${path}.canvases[${canvasIndex}]`, storyBlockIds, issues);
  });
}

function validateProject(project: Project, path: string, issues: ValidationIssue[]) {
  validateProjectContent(project, path, issues);
}

function expectedParentLevel(level: WorldMap["level"]): WorldMap["level"] | null {
  if (level === "world") return null;
  if (level === "region") return "world";
  return "region";
}

function validateVectorDrawing(
  drawing: WorldMap["vectorDrawing"],
  path: string,
  issues: ValidationIssue[]
) {
  if (drawing === undefined) return;
  if (!drawing || typeof drawing !== "object") {
    addIssue(issues, "invalid-vector-drawing", path, "地图矢量绘图必须是对象");
    return;
  }
  if (!Number.isFinite(drawing.width) || drawing.width <= 0) {
    addIssue(issues, "invalid-vector-drawing", `${path}.width`, "矢量画布宽度必须大于 0");
  }
  if (!Number.isFinite(drawing.height) || drawing.height <= 0) {
    addIssue(issues, "invalid-vector-drawing", `${path}.height`, "矢量画布高度必须大于 0");
  }
  const shapes = Array.isArray(drawing.shapes) ? drawing.shapes : [];
  validateUniqueIds(issues, shapes, `${path}.shapes`);
  shapes.forEach((shape, shapeIndex) => {
    if (!["path", "polygon", "marker", "label"].includes(shape.kind)) {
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
  point: GameMapPoint,
  path: string,
  characterIds: Set<string>,
  storyBlockIds: Set<string>,
  mapIds: Set<string>,
  issues: ValidationIssue[]
) {
  if (!Number.isFinite(point.x) || point.x < 0 || point.x > 1) {
    addIssue(issues, "invalid-map-point-coordinate", `${path}.x`, "地图点横坐标必须在 0 到 1 之间");
  }
  if (!Number.isFinite(point.y) || point.y < 0 || point.y > 1) {
    addIssue(issues, "invalid-map-point-coordinate", `${path}.y`, "地图点纵坐标必须在 0 到 1 之间");
  }
  if (!["region", "location", "landmark", "faction", "event"].includes(point.kind)) {
    addIssue(issues, "invalid-map-point-kind", `${path}.kind`, "地图点类型无效");
  }
  if (point.linkedMapId !== undefined && !mapIds.has(point.linkedMapId)) {
    addIssue(issues, "orphan-linked-map", `${path}.linkedMapId`, "地图点下钻地图不存在");
  }
  (Array.isArray(point.relatedCharacterIds) ? point.relatedCharacterIds : []).forEach(
    (characterId) => {
      if (!characterIds.has(characterId)) {
        addIssue(issues, "orphan-map-character", `${path}.relatedCharacterIds`, "地图点关联人物不存在");
      }
    }
  );
  (Array.isArray(point.relatedStoryBlockIds) ? point.relatedStoryBlockIds : []).forEach(
    (blockId) => {
      if (!storyBlockIds.has(blockId)) {
        addIssue(issues, "orphan-map-story-block", `${path}.relatedStoryBlockIds`, "地图点关联剧情块不存在");
      }
    }
  );
}

function validateGameProject(project: GameProject, path: string, issues: ValidationIssue[]) {
  validateProjectContent(project, path, issues);

  if (!project.game || typeof project.game !== "object") {
    addIssue(issues, "missing-game-module", `${path}.game`, "游戏项目缺少 game 模块");
    return;
  }
  const world = project.game.world;
  if (!world || typeof world !== "object") {
    addIssue(issues, "missing-world-module", `${path}.game.world`, "游戏项目缺少世界观模块");
    return;
  }
  const maps = Array.isArray(world.maps) ? world.maps : [];
  const mapIds = validateUniqueIds(issues, maps, `${path}.game.world.maps`);
  const mapsById = new Map(maps.map((map) => [map.id, map]));
  const characterIds = new Set(
    (Array.isArray(project.characters) ? project.characters : []).map((character) => character.id)
  );
  const storyBlockIds = new Set(
    (Array.isArray(project.storyBlocks) ? project.storyBlocks : []).map((block) => block.id)
  );

  if (project.game.activeMapId !== null && !mapIds.has(project.game.activeMapId)) {
    addIssue(issues, "invalid-active-map", `${path}.game.activeMapId`, "活动地图不存在");
  }

  maps.forEach((map, mapIndex) => {
    const mapPath = `${path}.game.world.maps[${mapIndex}]`;
    if (!["world", "region", "local"].includes(map.level)) {
      addIssue(issues, "invalid-map-level", `${mapPath}.level`, "地图层级无效");
    }
    const parentLevel = expectedParentLevel(map.level);
    if (parentLevel === null) {
      if (map.parentId !== null) {
        addIssue(issues, "invalid-map-parent", `${mapPath}.parentId`, "世界地图不能有父地图");
      }
    } else {
      const parent = map.parentId ? mapsById.get(map.parentId) : null;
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
  const gameProjects = Array.isArray(document.gameProjects) ? document.gameProjects : [];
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
  return { valid: issues.length === 0, issues };
}
