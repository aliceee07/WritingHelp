import type { BranchCanvas, LinearCanvas, NarrativeCanvas } from "../../domain/types";
import type { NarrativeViewFile } from "../model/entity-types";
import type { VaultPath } from "../model/vault-path";
import type { JsonCanvasDocument, JsonCanvasEdge, JsonCanvasFileNode } from "./json-canvas-types";

const DEFAULT_NODE_WIDTH = 260;
const DEFAULT_NODE_HEIGHT = 120;
const COLUMN_GAP = 320;
const ROW_GAP = 160;

function sceneRelativePath(sceneId: string, scenePaths: Map<string, VaultPath>): string {
  return scenePaths.get(sceneId)?.toString() ?? `场景/${sceneId}.md`;
}

export function projectLinearCanvasToJsonCanvas(
  view: NarrativeViewFile,
  canvas: LinearCanvas,
  scenePaths: Map<string, VaultPath>
): JsonCanvasDocument {
  const nodes: JsonCanvasFileNode[] = [];
  const edges: JsonCanvasEdge[] = [];

  const placements = [...(view.placements ?? canvas.placements)].sort((a, b) => a.order - b.order);
  placements.forEach((placement, index) => {
    const column = placement.act;
    const row = placement.order;
    nodes.push({
      id: placement.id,
      type: "file",
      file: sceneRelativePath(placement.blockId, scenePaths),
      x: column * COLUMN_GAP,
      y: row * ROW_GAP,
      width: DEFAULT_NODE_WIDTH,
      height: DEFAULT_NODE_HEIGHT
    });
    if (index > 0) {
      const previous = placements[index - 1];
      edges.push({
        id: `edge-${previous.id}-${placement.id}`,
        fromNode: previous.id,
        toNode: placement.id,
        label: ""
      });
    }
  });

  return { nodes, edges };
}

export function projectBranchCanvasToJsonCanvas(
  view: NarrativeViewFile,
  canvas: BranchCanvas,
  scenePaths: Map<string, VaultPath>
): JsonCanvasDocument {
  const nodes: JsonCanvasFileNode[] = (view.nodes ?? canvas.nodes).map((node) => ({
    id: node.id,
    type: "file",
    file: sceneRelativePath(node.blockId, scenePaths),
    x: node.lane * COLUMN_GAP,
    y: node.step * ROW_GAP,
    width: DEFAULT_NODE_WIDTH,
    height: DEFAULT_NODE_HEIGHT
  }));

  const edges: JsonCanvasEdge[] = (view.edges ?? canvas.edges).map((edge) => ({
    id: edge.id,
    fromNode: edge.from,
    toNode: edge.to,
    label: edge.label
  }));

  return { nodes, edges };
}

export function projectNarrativeViewToJsonCanvas(
  view: NarrativeViewFile,
  canvas: NarrativeCanvas,
  scenePaths: Map<string, VaultPath>
): JsonCanvasDocument {
  if (view.viewKind === "linear" && canvas.type === "linear") {
    return projectLinearCanvasToJsonCanvas(view, canvas, scenePaths);
  }
  if (view.viewKind === "branch" && canvas.type === "branch") {
    return projectBranchCanvasToJsonCanvas(view, canvas, scenePaths);
  }
  throw new Error("narrative view 与画布类型不匹配");
}

export function serializeJsonCanvas(document: JsonCanvasDocument): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}

export function parseJsonCanvas(content: string): JsonCanvasDocument {
  const parsed = JSON.parse(content) as JsonCanvasDocument;
  return {
    nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
    edges: Array.isArray(parsed.edges) ? parsed.edges : []
  };
}

/** Rebuild basic canvas layout from narrative view when .canvas file is missing. */
export function rebuildCanvasFromNarrativeView(
  view: NarrativeViewFile,
  scenePaths: Map<string, VaultPath>
): JsonCanvasDocument {
  if (view.viewKind === "linear") {
    const placements = [...(view.placements ?? [])].sort((a, b) => a.order - b.order);
    const fakeCanvas = {
      type: "linear" as const,
      placements
    } as LinearCanvas;
    return projectLinearCanvasToJsonCanvas(view, fakeCanvas, scenePaths);
  }
  const fakeCanvas = {
    type: "branch" as const,
    nodes: view.nodes ?? [],
    edges: view.edges ?? []
  } as BranchCanvas;
  return projectBranchCanvasToJsonCanvas(view, fakeCanvas, scenePaths);
}
