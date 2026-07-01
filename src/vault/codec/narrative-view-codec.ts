import { generateEntityId } from "../../domain/identity";
import type { ActDefinition, BranchEdge, BranchNode, LinearPlacement } from "../../domain/types";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { NarrativeViewFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

function serializeActs(acts: ActDefinition[]): string {
  return acts
    .map((act, index) => {
      const parts = [`${index + 1}. ${act.title}`];
      if (act.subtitle) parts.push(`   副标题: ${act.subtitle}`);
      if (act.description) parts.push(`   职责: ${act.description}`);
      if (act.color) parts.push(`   颜色: ${act.color}`);
      if (act.capacity) parts.push(`   容量: ${act.capacity}`);
      return parts.join("\n");
    })
    .join("\n");
}

function parseActs(content: string): ActDefinition[] {
  const acts: ActDefinition[] = [];
  const lines = content.replace(/\r\n?/g, "\n").split("\n").filter((line) => line.trim());
  let current: ActDefinition | null = null;
  for (const line of lines) {
    const titleMatch = /^\d+\.\s+(.+)$/.exec(line.trim());
    if (titleMatch) {
      if (current) acts.push(current);
      current = { title: titleMatch[1]?.trim() ?? "", subtitle: "", description: "", color: "#333333", capacity: 4 };
      continue;
    }
    if (!current) continue;
    const sub = /副标题:\s*(.+)/.exec(line.trim());
    if (sub) { current.subtitle = sub[1]?.trim() ?? ""; continue; }
    const duty = /职责:\s*(.+)/.exec(line.trim());
    if (duty) { current.description = duty[1]?.trim() ?? ""; continue; }
    const color = /颜色:\s*(.+)/.exec(line.trim());
    if (color) { current.color = color[1]?.trim() ?? current.color; continue; }
    const cap = /容量:\s*(\d+)/.exec(line.trim());
    if (cap) { current.capacity = Number(cap[1]); continue; }
  }
  if (current) acts.push(current);
  return acts;
}

function serializeLinearPlacements(placements: LinearPlacement[]): string {
  return placements
    .map((placement) => `- scene-id: ${placement.blockId}\n  placement-id: ${placement.id}\n  act: ${placement.act}\n  order: ${placement.order}`)
    .join("\n");
}

function parseLinearPlacements(content: string): LinearPlacement[] {
  const placements: LinearPlacement[] = [];
  const blocks = content.split(/\n(?=- scene-id:)/).filter((block) => block.trim());
  for (const block of blocks) {
    const blockId = /scene-id:\s*(\S+)/.exec(block)?.[1];
    const id = /placement-id:\s*(\S+)/.exec(block)?.[1];
    const act = Number(/act:\s*(\d+)/.exec(block)?.[1] ?? 0);
    const order = Number(/order:\s*(\d+)/.exec(block)?.[1] ?? 0);
    if (blockId && id) placements.push({ id, blockId, act, order });
  }
  return placements;
}

function serializeBranchNodes(nodes: BranchNode[]): string {
  return nodes
    .map((node) => `- scene-id: ${node.blockId}\n  node-id: ${node.id}\n  kind: ${node.kind}\n  lane: ${node.lane}\n  step: ${node.step}\n  act: ${node.act}`)
    .join("\n");
}

function parseBranchNodes(content: string): BranchNode[] {
  const nodes: BranchNode[] = [];
  const blocks = content.split(/\n(?=- scene-id:)/).filter((block) => block.trim());
  for (const block of blocks) {
    const blockId = /scene-id:\s*(\S+)/.exec(block)?.[1];
    const id = /node-id:\s*(\S+)/.exec(block)?.[1];
    const kind = (/kind:\s*(\S+)/.exec(block)?.[1] ?? "story") as BranchNode["kind"];
    const lane = Number(/lane:\s*(-?\d+)/.exec(block)?.[1] ?? 0);
    const step = Number(/step:\s*(\d+)/.exec(block)?.[1] ?? 0);
    const act = Number(/act:\s*(\d+)/.exec(block)?.[1] ?? 0);
    if (blockId && id) nodes.push({ id, blockId, kind, lane, step, act });
  }
  return nodes;
}

function serializeBranchEdges(edges: BranchEdge[]): string {
  return edges.map((edge) => `- from: ${edge.from}\n  to: ${edge.to}\n  edge-id: ${edge.id}\n  label: ${edge.label}`).join("\n");
}

function parseBranchEdges(content: string): BranchEdge[] {
  const edges: BranchEdge[] = [];
  const blocks = content.split(/\n(?=- from:)/).filter((block) => block.trim());
  for (const block of blocks) {
    const from = /from:\s*(\S+)/.exec(block)?.[1];
    const to = /to:\s*(\S+)/.exec(block)?.[1];
    const id = /edge-id:\s*(\S+)/.exec(block)?.[1];
    const label = /label:\s*(.*)/.exec(block)?.[1] ?? "";
    if (from && to && id) edges.push({ id, from, to, label: label.trim() });
  }
  return edges;
}

function serializeRouteSelections(selections: Record<string, string>): string {
  return Object.entries(selections)
    .map(([from, edgeId]) => `- from: ${from}\n  edge-id: ${edgeId}`)
    .join("\n");
}

function parseRouteSelections(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const blocks = content.split(/\n(?=- from:)/).filter((block) => block.trim());
  for (const block of blocks) {
    const from = /from:\s*(\S+)/.exec(block)?.[1];
    const edgeId = /edge-id:\s*(\S+)/.exec(block)?.[1];
    if (from && edgeId) result[from] = edgeId;
  }
  return result;
}

export function serializeNarrativeViewFile(entity: NarrativeViewFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("narrative-view", entity.id, {
    "project-id": entity.projectId,
    "view-kind": entity.viewKind,
    "created-at": entity.createdAt,
    "updated-at": entity.updatedAt,
    ...(entity.canvasFile ? { "canvas-file": entity.canvasFile } : {})
  }, entity.extra);

  const sections: Array<{ heading: string; content: string }> = [
    { heading: "幕", content: serializeActs(entity.acts) }
  ];

  if (entity.viewKind === "linear" && entity.placements) {
    sections.push({ heading: "线性编排", content: serializeLinearPlacements(entity.placements) });
  }
  if (entity.viewKind === "branch") {
    if (entity.nodes) sections.push({ heading: "节点", content: serializeBranchNodes(entity.nodes) });
    if (entity.edges) sections.push({ heading: "连线", content: serializeBranchEdges(entity.edges) });
    if (entity.actBreaks?.length) {
      sections.push({ heading: "幕分割线", content: entity.actBreaks.map((value) => `- column: ${value}`).join("\n") });
    }
    if (entity.routeSelections && Object.keys(entity.routeSelections).length) {
      sections.push({ heading: "路线选择", content: serializeRouteSelections(entity.routeSelections) });
    }
  }

  const body = buildMarkdownBody({
    title: entity.name,
    sections,
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseNarrativeViewFile(content: string, path?: string): VaultParseResult<NarrativeViewFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "narrative-view") {
    return parseFailure([{ code: "wrong-type", message: `期望 narrative-view，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  const viewKind = readStringField(parsed.fields, "view-kind");
  if (!projectId) return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);
  if (viewKind !== "linear" && viewKind !== "branch") {
    return parseFailure([{ code: "invalid-view-kind", message: "view-kind 必须为 linear 或 branch", location: { path } }]);
  }

  const body = splitSections(split.body);
  const acts = parseActs(body.sections.find((s) => s.heading === "幕")?.content ?? "");

  const result: NarrativeViewFile = {
    type: "narrative-view",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    viewKind,
    name: body.title,
    canvasFile: readStringField(parsed.fields, "canvas-file") || undefined,
    acts,
    createdAt: readStringField(parsed.fields, "created-at"),
    updatedAt: readStringField(parsed.fields, "updated-at"),
    body: body.userZone
  };

  if (viewKind === "linear") {
    result.placements = parseLinearPlacements(body.sections.find((s) => s.heading === "线性编排")?.content ?? "");
  } else {
    result.nodes = parseBranchNodes(body.sections.find((s) => s.heading === "节点")?.content ?? "");
    result.edges = parseBranchEdges(body.sections.find((s) => s.heading === "连线")?.content ?? "");
    const breaks = body.sections.find((s) => s.heading === "幕分割线")?.content ?? "";
    result.actBreaks = breaks
      .split("\n")
      .map((line) => Number(/column:\s*(\d+)/.exec(line)?.[1]))
      .filter((value) => Number.isFinite(value)) as number[];
    result.routeSelections = parseRouteSelections(body.sections.find((s) => s.heading === "路线选择")?.content ?? "");
  }

  return parseSuccess(result);
}

export function createNarrativeViewFile(
  partial: Omit<NarrativeViewFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): NarrativeViewFile {
  return {
    type: "narrative-view",
    schema: 1,
    extra: partial.extra ?? {},
    ...partial,
    id: partial.id || generateEntityId("view")
  };
}
