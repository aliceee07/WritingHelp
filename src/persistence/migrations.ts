import { assertMigratableSchemaVersion } from "../domain/schema-version";
import type {
  BranchCanvas,
  GameProject,
  LinearCanvas,
  NarrativeCanvas,
  Project,
  StoryBlock,
  WorkspaceTemplate,
  WorkspaceDocument
} from "../domain/types";
import { compactBranchLayout, normalizeBranchActBreaks } from "../domain/branch-layout";

interface LegacyBlock extends StoryBlock {
  act?: number;
  placementId?: string;
}

type LegacyProject = Partial<Project> & {
  id: string;
  name: string;
  acts?: Project["canvases"][number]["acts"];
  blocks?: LegacyBlock[];
};

type LegacyGameProject = Partial<GameProject> & {
  id: string;
  name: string;
  acts?: Project["canvases"][number]["acts"];
  blocks?: LegacyBlock[];
};

type LegacyTemplate = Partial<WorkspaceTemplate> & {
  id?: string;
  name?: string;
};

function normalizeCanvas(canvas: NarrativeCanvas): NarrativeCanvas {
  canvas.type = canvas.type || "linear";
  canvas.acts = Array.isArray(canvas.acts) ? canvas.acts : [];
  if (canvas.type === "linear") {
    const seen = new Set<string>();
    canvas.placements = (canvas.placements || [])
      .filter((placement) => {
        if (!placement.blockId || seen.has(placement.blockId)) return false;
        seen.add(placement.blockId);
        return true;
      })
      .map((placement, order) => ({ ...placement, order }));
    return canvas;
  }

  const seen = new Set<string>();
  const removedNodeIds = new Set<string>();
  canvas.nodes = (canvas.nodes || []).filter((node) => {
    if (!node.blockId || seen.has(node.blockId)) {
      removedNodeIds.add(node.id);
      return false;
    }
    seen.add(node.blockId);
    return true;
  });
  canvas.edges = (canvas.edges || []).filter(
    (edge) => !removedNodeIds.has(edge.from) && !removedNodeIds.has(edge.to)
  );
  const edgeIds = new Set(canvas.edges.map((edge) => edge.id));
  canvas.routeSelections = Object.fromEntries(
    Object.entries(canvas.routeSelections || {}).filter(([, edgeId]) => edgeIds.has(edgeId))
  );
  compactBranchLayout(canvas);
  normalizeBranchActBreaks(canvas, !Array.isArray(canvas.actBreaks));
  return canvas;
}

function migrateProject(project: LegacyProject, now: string): Project {
  project.characters = Array.isArray(project.characters) ? project.characters : [];
  project.notes = Array.isArray(project.notes) ? project.notes : [];
  project.logline = project.logline || "";
  project.createdAt = project.createdAt || now;
  project.updatedAt = project.updatedAt || now;

  if (Array.isArray(project.canvases)) {
    project.storyBlocks = Array.isArray(project.storyBlocks) ? project.storyBlocks : [];
    project.canvases = project.canvases.map(normalizeCanvas);
    project.activeCanvasId =
      project.canvases.find((canvas) => canvas.id === project.activeCanvasId)?.id ||
      project.canvases[0]?.id ||
      null;
    return project as Project;
  }

  const legacyBlocks = Array.isArray(project.blocks) ? project.blocks : [];
  const storyBlocks = legacyBlocks.map(({ act: _act, placementId: _placementId, ...block }) => block);
  const canvas: LinearCanvas = {
    id: `canvas-migrated-${project.id}`,
    name: "正式线性稿",
    type: "linear",
    acts: Array.isArray(project.acts) ? project.acts : [],
    placements: legacyBlocks.map((block, index) => ({
      id: block.placementId || `placement-${block.id}-${index}`,
      blockId: block.id,
      act: Number.isInteger(block.act) ? Number(block.act) : 0,
      order: index
    })),
    createdAt: now,
    updatedAt: now
  };

  return {
    id: project.id,
    name: project.name,
    logline: project.logline,
    storyBlocks,
    canvases: [canvas],
    activeCanvasId: canvas.id,
    characters: project.characters,
    notes: project.notes,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
  };
}

function createEmptyGameModule(): GameProject["game"] {
  return {
    activeMapId: null,
    world: {
      overview: "",
      history: {
        summary: "",
        eras: []
      },
      maps: []
    }
  };
}

function normalizeGameProject(project: LegacyGameProject, now: string): GameProject {
  const migrated = migrateProject(project, now);
  const sourceGame = project.game || createEmptyGameModule();
  const world = sourceGame.world || createEmptyGameModule().world;
  const maps = Array.isArray(world.maps)
    ? world.maps.map((map) => {
        const {
          referenceAssetId: _referenceAssetId,
          referenceUrl: _referenceUrl,
          points,
          vectorDrawing,
          ...rest
        } = map as typeof map & {
          referenceAssetId?: unknown;
          referenceUrl?: unknown;
        };
        return {
          ...rest,
          parentId: rest.parentId ?? null,
          points: Array.isArray(points)
            ? points.map((point) => ({
                ...point,
                relatedCharacterIds: Array.isArray(point.relatedCharacterIds)
                  ? point.relatedCharacterIds
                  : [],
                relatedStoryBlockIds: Array.isArray(point.relatedStoryBlockIds)
                  ? point.relatedStoryBlockIds
                  : []
              }))
            : [],
          vectorDrawing:
            vectorDrawing && typeof vectorDrawing === "object"
              ? {
                  ...vectorDrawing,
                  shapes: Array.isArray(vectorDrawing.shapes) ? vectorDrawing.shapes : []
                }
              : undefined
        };
      })
    : [];
  const game: GameProject["game"] = {
    activeMapId: maps.some((map) => map.id === sourceGame.activeMapId)
      ? sourceGame.activeMapId
      : null,
    world: {
      overview: world.overview || "",
      history: {
        summary: world.history?.summary || "",
        eras: Array.isArray(world.history?.eras)
          ? world.history.eras.map((era) => ({
              ...era,
              events: Array.isArray(era.events) ? era.events : []
            }))
          : []
      },
      maps
    }
  };
  return {
    ...migrated,
    game
  };
}

function normalizeTemplate(template: LegacyTemplate, index: number, now: string): WorkspaceTemplate {
  return {
    id: template.id || `template-migrated-${index}`,
    name: template.name || "未命名模板",
    summary: template.summary || "",
    content: template.content || "",
    ...(template.preset === "western-history" ? { preset: "western-history" as const } : {}),
    createdAt: template.createdAt || now,
    updatedAt: template.updatedAt || now
  };
}

export function migrateWorkspaceDocument(input: unknown, now = new Date().toISOString()): WorkspaceDocument {
  assertMigratableSchemaVersion(input);
  if (!input || typeof input !== "object") throw new Error("工作区必须是对象");
  const source = structuredClone(input) as Partial<WorkspaceDocument> & {
    projects?: LegacyProject[];
    gameProjects?: LegacyGameProject[];
  };
  if (!Array.isArray(source.projects)) throw new Error("工作区缺少 projects 数组");
  const projects = source.projects.map((project) => migrateProject(project, now));
  const gameProjects = Array.isArray(source.gameProjects)
    ? source.gameProjects.map((project) => normalizeGameProject(project, now))
    : [];
  const templates = Array.isArray(source.templates)
    ? source.templates.map((template, index) => normalizeTemplate(template as LegacyTemplate, index, now))
    : [];
  return {
    schemaVersion: 8,
    revision: Number(source.revision || 0),
    activeProjectId:
      projects.find((project) => project.id === source.activeProjectId)?.id || projects[0]?.id || null,
    projects,
    activeGameProjectId:
      gameProjects.find((project) => project.id === source.activeGameProjectId)?.id ||
      gameProjects[0]?.id ||
      null,
    gameProjects,
    templates,
    activeTemplateId:
      templates.find((template) => template.id === source.activeTemplateId)?.id ||
      templates[0]?.id ||
      null
  };
}
