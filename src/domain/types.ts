export type CanvasType = "linear" | "branch";
export type WorkspaceSchemaVersion = 8;
export type GameMapLevel = "world" | "region" | "local";
export type GameMapPointKind = "region" | "location" | "landmark" | "faction" | "event";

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

export interface GameVectorShapeBase {
  id: string;
  kind: "path" | "polygon" | "marker" | "label";
  label?: string;
  color: string;
}

export interface GameVectorPath extends GameVectorShapeBase {
  kind: "path";
  points: Array<{ x: number; y: number }>;
}

export interface GameVectorPolygon extends GameVectorShapeBase {
  kind: "polygon";
  points: Array<{ x: number; y: number }>;
  fill?: string;
}

export interface GameVectorMarker extends GameVectorShapeBase {
  kind: "marker";
  x: number;
  y: number;
}

export interface GameVectorLabel extends GameVectorShapeBase {
  kind: "label";
  x: number;
  y: number;
  text: string;
}

export type GameVectorShape =
  | GameVectorPath
  | GameVectorPolygon
  | GameVectorMarker
  | GameVectorLabel;

export interface GameVectorDrawing {
  width: number;
  height: number;
  shapes: GameVectorShape[];
}

export interface WorldEvent {
  id: string;
  title: string;
  time: string;
  description: string;
}

export interface WorldEra {
  id: string;
  title: string;
  period: string;
  summary: string;
  events: WorldEvent[];
}

export interface WorldHistory {
  summary: string;
  eras: WorldEra[];
}

export interface GameMapPoint {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: GameMapPointKind;
  description: string;
  linkedMapId?: string;
  relatedCharacterIds: string[];
  relatedStoryBlockIds: string[];
}

export interface WorldMap {
  id: string;
  parentId: string | null;
  level: GameMapLevel;
  timeSlice?: string;
  name: string;
  description: string;
  vectorDrawing?: GameVectorDrawing;
  points: GameMapPoint[];
}

export interface WorldModule {
  overview: string;
  history: WorldHistory;
  maps: WorldMap[];
}

export interface GameModule {
  world: WorldModule;
  activeMapId: string | null;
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

export interface GameProject {
  id: string;
  name: string;
  logline: string;
  storyBlocks: StoryBlock[];
  canvases: NarrativeCanvas[];
  activeCanvasId: string | null;
  characters: Character[];
  notes: Note[];
  game: GameModule;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceTemplate {
  id: string;
  name: string;
  summary: string;
  content: string;
  preset?: "western-history";
  createdAt: string;
  updatedAt: string;
}

export type GameContentExportTarget = "ai-markdown-review";

export interface GameContentExportMapPoint {
  id: string;
  name: string;
  kind: GameMapPointKind;
  description: string;
  coordinates: { x: number; y: number };
  linkedMapId?: string;
  relatedCharacterIds: string[];
  relatedStoryBlockIds: string[];
}

export interface GameContentExportMap {
  id: string;
  parentId: string | null;
  level: GameMapLevel;
  timeSlice?: string;
  name: string;
  description: string;
  points: GameContentExportMapPoint[];
}

export interface GameContentExportCharacter {
  id: string;
  name: string;
  short: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
}

export interface GameContentExportStoryBlock {
  id: string;
  title: string;
  summary: string;
  characterIds: string[];
  emotion: number;
  emotionLabel?: string;
  theory: string;
  notes: string;
}

export interface GameContentExportStoryboard {
  id: string;
  name: string;
  type: CanvasType;
  blockIds: string[];
}

export interface GameContentExport {
  format: "actcanvas-game-content";
  version: 1;
  target: GameContentExportTarget;
  exportedAt: string;
  source: {
    workspaceSchemaVersion: WorkspaceSchemaVersion;
    gameProjectId: string;
  };
  project: {
    id: string;
    name: string;
    logline: string;
  };
  world: {
    overview: string;
    history: WorldHistory;
    maps: GameContentExportMap[];
  };
  characters: GameContentExportCharacter[];
  storyBlocks: GameContentExportStoryBlock[];
  storyboards: GameContentExportStoryboard[];
}

export interface WorkspaceDocument {
  schemaVersion: WorkspaceSchemaVersion;
  revision: number;
  activeProjectId: string | null;
  projects: Project[];
  activeGameProjectId: string | null;
  gameProjects: GameProject[];
  templates?: WorkspaceTemplate[];
  activeTemplateId?: string | null;
}
