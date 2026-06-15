export type CanvasType = "linear" | "branch";

export interface StoryBlock {
  id: string;
  title: string;
  summary: string;
  characters: string[];
  emotion: number;
  emotionLabel?: string;
  characterDisplay?: string;
  theory: string;
  notes: string;
  aiOptimization?: {
    sourceCanvasId: string;
    sourceBlockIds: string[];
    sourceItemId: string;
  };
}

export interface ActDefinition {
  title: string;
  subtitle: string;
  description: string;
  color: string;
  capacity: number;
}

export interface LinearPlacement {
  id: string;
  blockId: string;
  act: number;
  order: number;
}

export interface BranchNode {
  id: string;
  blockId: string;
  kind: "story" | "choice" | "merge" | "ending";
  lane: number;
  step: number;
  act: number;
}

export interface BranchEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

interface CanvasBase {
  id: string;
  name: string;
  acts: ActDefinition[];
  createdAt: string;
  updatedAt: string;
  aiOptimization?: {
    sourceCanvasId: string;
    scope: "linear" | "branch-full" | "branch-path";
    model: string;
    createdAt: string;
  };
}

export interface LinearCanvas extends CanvasBase {
  type: "linear";
  placements: LinearPlacement[];
}

export interface BranchCanvas extends CanvasBase {
  type: "branch";
  nodes: BranchNode[];
  edges: BranchEdge[];
  actBreaks: number[];
  routeSelections: Record<string, string>;
}

export type NarrativeCanvas = LinearCanvas | BranchCanvas;

export interface Character {
  id: string;
  name: string;
  short: string;
  color: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
  aiOptimization?: {
    sourceCanvasId: string;
    sourceCharacterId?: string;
  };
}

export interface Note {
  id: string;
  title: string;
  category: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  logline: string;
  contentRevision?: string;
  storyBlocks: StoryBlock[];
  canvases: NarrativeCanvas[];
  activeCanvasId: string | null;
  characters: Character[];
  notes: Note[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceDocument {
  schemaVersion: number;
  revision: number;
  activeProjectId: string | null;
  projects: Project[];
}
