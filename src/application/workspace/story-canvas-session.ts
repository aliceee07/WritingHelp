import type {
  ActDefinition,
  BranchCanvas,
  BranchEdge,
  BranchNode,
  Character,
  LinearCanvas,
  LinearPlacement,
  NarrativeCanvas,
  Note,
  Project,
  StoryBlock,
  WorkspaceDocument
} from "../../domain/types";

/**
 * Story canvas UI editing buffer. Values flow UI -> Project only through
 * `commitStoryCanvasViewToProject`; never sync back during render/read selectors.
 */
export interface StoryBlockView extends StoryBlock {
  blockId?: string;
  placementId?: string;
  act?: number;
}

export interface StoryCanvasViewState {
  activeCanvasId: string | null;
  acts: ActDefinition[];
  blocks: StoryBlockView[];
  characters: Character[];
  notes: Note[];
  branchNodes: BranchNode[];
  branchEdges: BranchEdge[];
  branchActBreaks: number[];
  branchRouteSelections: Record<string, string>;
}

export interface WorkspaceRootFields {
  schemaVersion: WorkspaceDocument["schemaVersion"];
  revision: number;
  activeProjectId: string | null;
  projects: Project[];
  activeGameProjectId: string | null;
  gameProjects: WorkspaceDocument["gameProjects"];
  activeTemplateId?: string | null;
  templates?: WorkspaceDocument["templates"];
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function upsertStoryBlockInProject(project: Project, block: StoryBlockView): void {
  const blockId = block.blockId || block.id;
  const storyFields: StoryBlock = {
    id: blockId,
    title: block.title,
    summary: block.summary,
    characters: clone(block.characters || []),
    emotion: Number(block.emotion || 0),
    emotionLabel: block.emotionLabel || "",
    characterDisplay: block.characterDisplay || "",
    theory: block.theory || "未标记",
    notes: block.notes || "",
    aiOptimization: block.aiOptimization ? clone(block.aiOptimization) : undefined
  };
  const existing = project.storyBlocks.find((item) => item.id === blockId);
  if (existing) {
    Object.assign(existing, storyFields);
    return;
  }
  project.storyBlocks.push(storyFields);
}

function findActiveCanvas(project: Project, activeCanvasId: string | null): NarrativeCanvas | null {
  if (!activeCanvasId) {
    return project.canvases[0] || null;
  }
  return project.canvases.find((canvas) => canvas.id === activeCanvasId) || project.canvases[0] || null;
}

function applyLinearPlacements(canvas: LinearCanvas, blocks: StoryBlockView[]): void {
  const seenBlockIds = new Set<string>();
  canvas.placements = blocks
    .filter((block) => {
      const blockId = block.blockId || block.id;
      if (seenBlockIds.has(blockId)) return false;
      seenBlockIds.add(blockId);
      return true;
    })
    .map((block, index) => {
      const blockId = block.blockId || block.id;
      const placementId = block.placementId || `placement-${Date.now()}-${index}`;
      block.placementId = placementId;
      return {
        id: placementId,
        blockId,
        act: Number.isInteger(block.act) ? Number(block.act) : 0,
        order: index
      } satisfies LinearPlacement;
    });
}

function applyBranchCanvas(canvas: BranchCanvas, view: StoryCanvasViewState): void {
  canvas.nodes = clone(view.branchNodes);
  canvas.edges = clone(view.branchEdges);
  canvas.actBreaks = clone(view.branchActBreaks);
  canvas.routeSelections = clone(view.branchRouteSelections);
}

/**
 * ONE-WAY WRITE: story UI mirror -> `Project` document fields.
 * Read paths must not call this; use `workspaceWithStoryCanvasView` for selectors.
 */
export function commitStoryCanvasViewToProject(view: StoryCanvasViewState, project: Project): void {
  view.blocks.forEach((block) => upsertStoryBlockInProject(project, block));
  project.characters = view.characters;
  project.notes = view.notes;
  project.activeCanvasId = view.activeCanvasId;
  const canvas = findActiveCanvas(project, view.activeCanvasId);
  if (!canvas) return;
  canvas.acts = clone(view.acts);
  if (canvas.type === "linear") {
    applyLinearPlacements(canvas, view.blocks);
    return;
  }
  applyBranchCanvas(canvas, view);
}

/** Read-only projection for serialization, previews and dry-run commands. */
export function workspaceWithStoryCanvasView(
  workspace: WorkspaceDocument,
  view: StoryCanvasViewState,
  projectId: string
): WorkspaceDocument {
  const next = clone(workspace);
  const project = next.projects.find((item) => item.id === projectId);
  if (!project) return next;
  commitStoryCanvasViewToProject(view, project);
  return next;
}

export function readWorkspaceDocument(fields: WorkspaceRootFields): WorkspaceDocument {
  return {
    schemaVersion: fields.schemaVersion,
    revision: fields.revision,
    activeProjectId: fields.activeProjectId,
    projects: fields.projects,
    activeGameProjectId: fields.activeGameProjectId,
    gameProjects: fields.gameProjects,
    activeTemplateId: fields.activeTemplateId ?? null,
    templates: fields.templates ?? []
  };
}
