import { countCharacterReferenceImpact } from "../entity-reference-cleanup";
import type { BranchCanvas, GameProject, Project, WorkspaceDocument } from "../../domain/types";
import type { ParsedBranchCanvasDocument } from "./targets/branch-canvas";
import type { ParsedCharactersDocument } from "./targets/characters";
import type { ParsedNotesDocument } from "./targets/notes";
import type { ParsedMapDocument } from "./targets/map";
import type { ParsedTemplateDocument } from "./targets/template";
import type { ParsedWorldDocument } from "./targets/world";

export interface DocumentDeletionPreview {
  totalCount: number;
  characterIds: string[];
  noteIds: string[];
  eraIds: string[];
  eventIds: string[];
  pointIds: string[];
  templateIds: string[];
  nodeIds: string[];
  edgeIds: string[];
  characterReferenceImpact: ReturnType<typeof countCharacterReferenceImpact> | null;
}

function emptyDeletionPreview(): DocumentDeletionPreview {
  return {
    totalCount: 0,
    characterIds: [],
    noteIds: [],
    eraIds: [],
    eventIds: [],
    pointIds: [],
    templateIds: [],
    nodeIds: [],
    edgeIds: [],
    characterReferenceImpact: null
  };
}

function storyProjectById(document: WorkspaceDocument, projectId: string): Project | undefined {
  return document.projects.find((candidate) => candidate.id === projectId);
}

function gameProjectById(document: WorkspaceDocument, projectId: string): GameProject | undefined {
  return document.gameProjects.find((candidate) => candidate.id === projectId);
}

function resolveProjectByKind(
  workspace: WorkspaceDocument,
  projectId: string,
  projectKind: "story" | "game" | undefined
): Project | GameProject | undefined {
  return projectKind === "game"
    ? gameProjectById(workspace, projectId)
    : storyProjectById(workspace, projectId);
}

function previewBranchCanvasDeletions(
  canvas: BranchCanvas,
  parsed: ParsedBranchCanvasDocument
): DocumentDeletionPreview {
  const survivingNodeIds = new Set(
    parsed.nodes.map((entry) => entry.id).filter((id): id is string => Boolean(id))
  );
  const nodeIds = canvas.nodes.map((node) => node.id).filter((id) => !survivingNodeIds.has(id));

  const survivingEdgeIds = new Set(
    parsed.edges.map((entry) => entry.id).filter((id): id is string => Boolean(id))
  );
  const edgeIds = canvas.edges.map((edge) => edge.id).filter((id) => !survivingEdgeIds.has(id));

  return {
    totalCount: nodeIds.length + edgeIds.length,
    characterIds: [],
    noteIds: [],
    eraIds: [],
    eventIds: [],
    pointIds: [],
    templateIds: [],
    nodeIds,
    edgeIds,
    characterReferenceImpact: null
  };
}

function previewCharacterDeletions(
  project: Project | GameProject,
  parsed: ParsedCharactersDocument
): DocumentDeletionPreview {
  const survivingIds = new Set(
    parsed.characters.map((entry) => entry.id).filter((id): id is string => Boolean(id))
  );
  const characterIds = project.characters
    .map((character) => character.id)
    .filter((id) => !survivingIds.has(id));

  return {
    totalCount: characterIds.length,
    characterIds,
    noteIds: [],
    eraIds: [],
    eventIds: [],
    pointIds: [],
    templateIds: [],
    nodeIds: [],
    edgeIds: [],
    characterReferenceImpact: characterIds.length
      ? countCharacterReferenceImpact(project, characterIds)
      : null
  };
}

function previewNoteDeletions(project: Project, parsed: ParsedNotesDocument): DocumentDeletionPreview {
  const survivingIds = new Set(
    parsed.notes.map((entry) => entry.id).filter((id): id is string => Boolean(id))
  );
  const noteIds = project.notes.map((note) => note.id).filter((id) => !survivingIds.has(id));

  return {
    totalCount: noteIds.length,
    characterIds: [],
    noteIds,
    eraIds: [],
    eventIds: [],
    pointIds: [],
    templateIds: [],
    nodeIds: [],
    edgeIds: [],
    characterReferenceImpact: null
  };
}

function previewWorldDeletions(
  project: GameProject,
  parsed: ParsedWorldDocument
): DocumentDeletionPreview {
  const survivingEraIds = new Set(
    parsed.eras.map((era) => era.id).filter((id): id is string => Boolean(id))
  );
  const eraIds = project.game.world.history.eras
    .map((era) => era.id)
    .filter((id) => !survivingEraIds.has(id));

  const survivingEventIds = new Set(
    parsed.eras.flatMap((era) => era.events.map((event) => event.id).filter(Boolean))
  );
  const eventIds: string[] = [];
  for (const era of project.game.world.history.eras) {
    if (survivingEraIds.has(era.id)) {
      for (const event of era.events) {
        if (!survivingEventIds.has(event.id)) eventIds.push(event.id);
      }
    }
  }

  return {
    totalCount: eraIds.length + eventIds.length,
    characterIds: [],
    noteIds: [],
    eraIds,
    eventIds,
    pointIds: [],
    templateIds: [],
    nodeIds: [],
    edgeIds: [],
    characterReferenceImpact: null
  };
}

function previewMapDeletions(
  project: GameProject,
  mapId: string,
  parsed: ParsedMapDocument
): DocumentDeletionPreview {
  const map = project.game.world.maps.find((candidate) => candidate.id === mapId);
  if (!map) return emptyDeletionPreview();

  const survivingIds = new Set(
    parsed.points.map((entry) => entry.id).filter((id): id is string => Boolean(id))
  );
  const pointIds = map.points.map((point) => point.id).filter((id) => !survivingIds.has(id));

  return {
    totalCount: pointIds.length,
    characterIds: [],
    noteIds: [],
    eraIds: [],
    eventIds: [],
    pointIds,
    templateIds: [],
    nodeIds: [],
    edgeIds: [],
    characterReferenceImpact: null
  };
}

function previewTemplateDeletions(
  workspace: WorkspaceDocument,
  parsed: ParsedTemplateDocument
): DocumentDeletionPreview {
  const templates = Array.isArray(workspace.templates) ? workspace.templates : [];
  const survivingIds = new Set(
    parsed.templates.map((entry) => entry.id).filter((id): id is string => Boolean(id))
  );
  const templateIds = templates.map((template) => template.id).filter((id) => !survivingIds.has(id));

  return {
    totalCount: templateIds.length,
    characterIds: [],
    noteIds: [],
    eraIds: [],
    eventIds: [],
    pointIds: [],
    templateIds,
    nodeIds: [],
    edgeIds: [],
    characterReferenceImpact: null
  };
}

export function previewDocumentDeletions(
  kind: string,
  workspace: WorkspaceDocument,
  context: {
    projectId?: string;
    canvasId?: string;
    mapId?: string;
    templateId?: string;
    projectKind?: "story" | "game";
  },
  parsedDoc: unknown
): DocumentDeletionPreview {
  if (kind === "characters") {
    const project = resolveProjectByKind(workspace, context.projectId ?? "", context.projectKind);
    if (!project) return emptyDeletionPreview();
    return previewCharacterDeletions(project, parsedDoc as ParsedCharactersDocument);
  }

  if (kind === "notes") {
    const project = storyProjectById(workspace, context.projectId ?? "");
    if (!project) return emptyDeletionPreview();
    return previewNoteDeletions(project, parsedDoc as ParsedNotesDocument);
  }

  if (kind === "world") {
    const project = gameProjectById(workspace, context.projectId ?? "");
    if (!project) return emptyDeletionPreview();
    return previewWorldDeletions(project, parsedDoc as ParsedWorldDocument);
  }

  if (kind === "map" && context.projectId && context.mapId) {
    const project = gameProjectById(workspace, context.projectId);
    if (!project) return emptyDeletionPreview();
    return previewMapDeletions(project, context.mapId, parsedDoc as ParsedMapDocument);
  }

  if (kind === "template" && !context.templateId) {
    return previewTemplateDeletions(workspace, parsedDoc as ParsedTemplateDocument);
  }

  if (kind === "branch-canvas" && context.projectId && context.canvasId) {
    const project = resolveProjectByKind(workspace, context.projectId, context.projectKind);
    const canvas = project?.canvases.find((candidate) => candidate.id === context.canvasId);
    if (!canvas || canvas.type !== "branch") return emptyDeletionPreview();
    return previewBranchCanvasDeletions(canvas, parsedDoc as ParsedBranchCanvasDocument);
  }

  return emptyDeletionPreview();
}
