import type { VaultPath } from "./vault-path";
import type { VersionedTextFile } from "./versioned-text-file";
import type { VaultOpaqueFile } from "./vault-opaque-file";
import type {
  ActDefinition,
  BranchCanvas,
  BranchEdge,
  BranchNode,
  Character,
  GameMapLevel,
  GameMapPoint,
  GameMapPointKind,
  GameVectorDrawing,
  LinearCanvas,
  LinearPlacement,
  Note,
  StoryBlock,
  WorldEra,
  WorldEvent
} from "../../domain/types";

/** Parsed frontmatter with unknown keys preserved for round-trip. */
export interface VaultFrontmatterBase {
  type: string;
  schema: number;
  id: string;
  extra: Record<string, unknown>;
}

export interface VaultManifestFile extends VaultFrontmatterBase {
  type: "vault";
  projectLinks: Array<{ id: string; name: string; path: string }>;
  templateLinks: Array<{ id: string; name: string; path: string }>;
  title: string;
  body: string;
}

export interface ProjectFile extends VaultFrontmatterBase {
  type: "project";
  projectKind: "drama" | "game";
  status?: string;
  name: string;
  logline: string;
  createdAt: string;
  updatedAt: string;
  contentRevision?: string;
  activeCanvasId?: string | null;
  activeMapId?: string | null;
  body: string;
}

export interface CharacterFile extends VaultFrontmatterBase {
  type: "character";
  projectId: string;
  name: string;
  short: string;
  color: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
  body: string;
}

export interface SceneFile extends VaultFrontmatterBase {
  type: "scene";
  projectId: string;
  title: string;
  summary: string;
  characters: string[];
  emotion: number;
  emotionLabel?: string;
  characterDisplay?: string;
  theory: string;
  act?: number;
  sequence?: number;
  sceneNumber?: number;
  sections: Record<string, string>;
  userBody: string;
}

export interface NarrativeViewFile extends VaultFrontmatterBase {
  type: "narrative-view";
  projectId: string;
  viewKind: "linear" | "branch";
  name: string;
  canvasFile?: string;
  acts: ActDefinition[];
  createdAt: string;
  updatedAt: string;
  placements?: LinearPlacement[];
  nodes?: BranchNode[];
  edges?: BranchEdge[];
  actBreaks?: number[];
  routeSelections?: Record<string, string>;
  body: string;
}

export interface NoteFile extends VaultFrontmatterBase {
  type: "note";
  projectId: string;
  title: string;
  category: string;
  pinned: boolean;
  updatedAt: string;
  body: string;
}

export interface WorldOverviewFile extends VaultFrontmatterBase {
  type: "world-overview";
  projectId: string;
  overview: string;
  historySummary: string;
  body: string;
}

export interface WorldEraFile extends VaultFrontmatterBase {
  type: "world-era";
  projectId: string;
  title: string;
  period: string;
  summary: string;
  body: string;
}

export interface WorldEventFile extends VaultFrontmatterBase {
  type: "world-event";
  projectId: string;
  eraId: string;
  title: string;
  time: string;
  description: string;
  body: string;
}

export interface MapFile extends VaultFrontmatterBase {
  type: "map";
  projectId: string;
  parentId: string | null;
  level: GameMapLevel;
  timeSlice?: string;
  name: string;
  description: string;
  vectorDrawing?: GameVectorDrawing;
  points: GameMapPoint[];
  body: string;
}

export interface TemplateFile extends VaultFrontmatterBase {
  type: "template";
  name: string;
  summary: string;
  preset?: string;
  createdAt: string;
  updatedAt: string;
  body: string;
}

export type VaultEntityFile =
  | VaultManifestFile
  | ProjectFile
  | CharacterFile
  | SceneFile
  | NarrativeViewFile
  | NoteFile
  | WorldOverviewFile
  | WorldEraFile
  | WorldEventFile
  | MapFile
  | TemplateFile;

export interface VaultFileSet {
  manifest: VersionedTextFile;
  files: VersionedTextFile[];
  canvasFiles: VersionedTextFile[];
  /** Non-actcanvas markdown, attachments, .obsidian — preserved verbatim. */
  preservedFiles?: VersionedTextFile[];
  /** Binary or non-text files tracked by metadata only. */
  opaqueFiles?: VaultOpaqueFile[];
  /** Persisted entityId → path index used during open/partition. */
  entityPathIndex?: Record<string, string>;
  /** Unresolved persisted index entries — block workspace load. */
  entityPathOwnershipErrors?: Array<{ path: string; message: string; entityId: string }>;
}

export interface ParsedVaultFile {
  path: VaultPath;
  entity: VaultEntityFile;
}

/** Semantic model rebuilt from vault files — migration intermediate representation. */
export interface VaultSemanticModel {
  vaultId: string;
  activeProjectId?: string | null;
  activeGameProjectId?: string | null;
  activeTemplateId?: string | null;
  projects: Array<{
    file: ProjectFile;
    path: VaultPath;
    characters: Array<{ file: CharacterFile; path: VaultPath }>;
    scenes: Array<{ file: SceneFile; path: VaultPath }>;
    narrativeViews: Array<{ file: NarrativeViewFile; path: VaultPath; canvasPath?: VaultPath }>;
    notes: Array<{ file: NoteFile; path: VaultPath }>;
    worldOverview?: { file: WorldOverviewFile; path: VaultPath };
    eras: Array<{ file: WorldEraFile; path: VaultPath; events: Array<{ file: WorldEventFile; path: VaultPath }> }>;
    maps: Array<{ file: MapFile; path: VaultPath }>;
  }>;
  templates: Array<{ file: TemplateFile; path: VaultPath }>;
}

export function sceneFileFromStoryBlock(block: StoryBlock, projectId: string): Omit<SceneFile, "extra" | "type" | "schema" | "id"> {
  return {
    projectId,
    title: block.title,
    summary: block.summary,
    characters: [...block.characters],
    emotion: block.emotion,
    emotionLabel: block.emotionLabel,
    theory: block.theory,
    sections: { 创作备注: block.notes },
    userBody: ""
  };
}

export function characterFileFromCharacter(character: Character, projectId: string): Omit<CharacterFile, "extra" | "type" | "schema" | "id"> {
  return {
    projectId,
    name: character.name,
    short: character.short,
    color: character.color,
    role: character.role,
    goal: character.goal,
    conflict: character.conflict,
    arc: character.arc,
    body: ""
  };
}

export function noteFileFromNote(note: Note, projectId: string): Omit<NoteFile, "extra" | "type" | "schema" | "id"> {
  return {
    projectId,
    title: note.title,
    category: note.category,
    pinned: note.pinned,
    updatedAt: note.updatedAt,
    body: note.content
  };
}

export type { Character, StoryBlock, Note, LinearCanvas, BranchCanvas, WorldEra, WorldEvent, GameMapPointKind };
