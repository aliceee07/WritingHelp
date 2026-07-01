/** Minimal JSON Canvas 1.0 types for narrative view projection. */

export interface JsonCanvasPosition {
  x: number;
  y: number;
}

export interface JsonCanvasSize {
  width: number;
  height: number;
}

export interface JsonCanvasNodeBase extends JsonCanvasPosition, JsonCanvasSize {
  id: string;
  color?: string;
}

export interface JsonCanvasTextNode extends JsonCanvasNodeBase {
  type: "text";
  text: string;
}

export interface JsonCanvasFileNode extends JsonCanvasNodeBase {
  type: "file";
  file: string;
}

export interface JsonCanvasLinkNode extends JsonCanvasNodeBase {
  type: "link";
  url: string;
}

export interface JsonCanvasGroupNode extends JsonCanvasNodeBase {
  type: "group";
  label?: string;
}

export type JsonCanvasNode =
  | JsonCanvasTextNode
  | JsonCanvasFileNode
  | JsonCanvasLinkNode
  | JsonCanvasGroupNode;

export interface JsonCanvasEdge {
  id: string;
  fromNode: string;
  toNode: string;
  fromSide?: "top" | "right" | "bottom" | "left";
  toSide?: "top" | "right" | "bottom" | "left";
  color?: string;
  label?: string;
}

export interface JsonCanvasDocument {
  nodes: JsonCanvasNode[];
  edges: JsonCanvasEdge[];
}

export const JSON_CANVAS_VERSION = "1.0" as const;
