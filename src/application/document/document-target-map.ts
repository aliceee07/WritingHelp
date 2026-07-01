import type { ParsedBranchCanvasDocument, BranchCanvasDocumentContext } from "./targets/branch-canvas";
import type { ParsedCharactersDocument, CharactersDocumentContext } from "./targets/characters";
import type { ParsedCanvasDocument, LinearCanvasDocumentContext } from "./targets/linear-canvas";
import type { ParsedMapDocument, MapDocumentContext } from "./targets/map";
import type { ParsedNotesDocument, NotesDocumentContext } from "./targets/notes";
import type { ParsedTemplateDocument, TemplateDocumentContext } from "./targets/template";
import type { ParsedWorldDocument, WorldDocumentContext } from "./targets/world";

export interface DocumentTargetMap {
  "linear-canvas": {
    context: LinearCanvasDocumentContext;
    doc: ParsedCanvasDocument;
  };
  "branch-canvas": {
    context: BranchCanvasDocumentContext;
    doc: ParsedBranchCanvasDocument;
  };
  characters: {
    context: CharactersDocumentContext;
    doc: ParsedCharactersDocument;
  };
  notes: {
    context: NotesDocumentContext;
    doc: ParsedNotesDocument;
  };
  world: {
    context: WorldDocumentContext;
    doc: ParsedWorldDocument;
  };
  map: {
    context: MapDocumentContext;
    doc: ParsedMapDocument;
  };
  template: {
    context: TemplateDocumentContext;
    doc: ParsedTemplateDocument;
  };
}

export type DocumentTargetKind = keyof DocumentTargetMap;

export type DocumentTargetContext<TKind extends DocumentTargetKind> =
  DocumentTargetMap[TKind]["context"];

export type DocumentTargetDoc<TKind extends DocumentTargetKind> = DocumentTargetMap[TKind]["doc"];

export type ApplyDocumentCommandFields<TKind extends DocumentTargetKind> = {
  type: "apply-document";
  target: TKind;
  doc: DocumentTargetDoc<TKind>;
  projectId?: string;
  projectKind?: "story" | "game";
  canvasId?: string;
  mapId?: string;
  templateId?: string;
};

export type ApplyDocumentCommand = {
  [K in DocumentTargetKind]: ApplyDocumentCommandFields<K>;
}[DocumentTargetKind];

export function isDocumentTargetKind(value: string): value is DocumentTargetKind {
  return (
    value === "linear-canvas" ||
    value === "branch-canvas" ||
    value === "characters" ||
    value === "notes" ||
    value === "world" ||
    value === "map" ||
    value === "template"
  );
}

export function assertDocumentTargetKind(value: string): DocumentTargetKind {
  if (!isDocumentTargetKind(value)) {
    throw new Error(`未知文档目标类型：${value}`);
  }
  return value;
}

export function validateApplyDocumentCommand(command: {
  type?: unknown;
  target: unknown;
  doc: unknown;
  projectId?: unknown;
  projectKind?: unknown;
  canvasId?: unknown;
  mapId?: unknown;
  templateId?: unknown;
}): command is ApplyDocumentCommand {
  if (command.type !== undefined && command.type !== "apply-document") return false;
  if (!isDocumentTargetKind(String(command.target))) return false;
  if (command.doc === null || typeof command.doc !== "object") return false;

  switch (command.target) {
    case "linear-canvas":
    case "branch-canvas":
      return typeof command.projectId === "string" && typeof command.canvasId === "string";
    case "characters":
      return (
        typeof command.projectId === "string" &&
        (command.projectKind === "story" || command.projectKind === "game")
      );
    case "notes":
    case "world":
      return typeof command.projectId === "string";
    case "map":
      return typeof command.projectId === "string" && typeof command.mapId === "string";
    case "template":
      return true;
    default:
      return false;
  }
}

export function buildDocumentApplyContext(command: ApplyDocumentCommand): Record<string, unknown> {
  switch (command.target) {
    case "linear-canvas":
    case "branch-canvas":
      return {
        projectId: command.projectId || "",
        canvasId: command.canvasId || "",
        ...(command.projectKind ? { projectKind: command.projectKind } : {})
      };
    case "characters":
      return {
        projectId: command.projectId || "",
        projectKind: command.projectKind || "story"
      };
    case "notes":
    case "world":
      return { projectId: command.projectId || "" };
    case "map":
      return {
        projectId: command.projectId || "",
        mapId: command.mapId || ""
      };
    case "template":
      return command.templateId ? { templateId: command.templateId } : {};
    default:
      return {};
  }
}
