import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { rejectUnsafeDocumentId } from "../external-id-validation";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import { clampEmotion, resolveCharacterNames } from "../narrative-helpers";
import {
  compactBranchLayout,
  normalizeBranchActBreaks
} from "../../../domain/branch-layout";
import type {
  BranchCanvas,
  BranchEdge,
  BranchNode,
  GameProject,
  Project,
  StoryBlock,
  WorkspaceDocument
} from "../../../domain/types";

export type BranchCanvasProjectKind = "story" | "game";

export interface BranchCanvasDocumentContext {
  projectId: string;
  canvasId: string;
  projectKind?: BranchCanvasProjectKind;
}

export interface ParsedBranchBlock {
  id?: string;
  title: string;
  summary: string;
  theory: string;
  emotion: number;
  characterNames: string[];
  notes: string;
  sourceLine?: number;
}

export interface ParsedBranchNode {
  id?: string;
  refKey: string;
  kind: BranchNode["kind"];
  lane: number;
  step: number;
  act: number;
  block: ParsedBranchBlock;
  sourceLine: number;
}

export interface ParsedBranchEdge {
  id?: string;
  fromRef: string;
  toRef: string;
  label: string;
  sourceLine: number;
}

export interface ParsedBranchRouteSelection {
  nodeRef: string;
  edgeRef: string;
  sourceLine: number;
}

export interface ParsedBranchCanvasDocument {
  projectName?: string;
  logline?: string;
  acts: Array<{
    index: number;
    title?: string;
    subtitle?: string;
    description?: string;
  }>;
  actBreaks: number[];
  nodes: ParsedBranchNode[];
  edges: ParsedBranchEdge[];
  routeSelections: ParsedBranchRouteSelection[];
}

export interface BranchCanvasParseIssue {
  message: string;
  line: number;
}

const SECTION_BRANCH = "## 分支图";
const SECTION_EDGES = "## 连线";
const SECTION_ACT_BREAKS = "## 幕分割线";
const SECTION_ROUTES = "## 路线选择";

const FIELD_KIND = "类型";
const FIELD_LANE = "泳道";
const FIELD_STEP = "步进";
const FIELD_ACT = "幕";
const FIELD_BEAT = "结构节拍";
const FIELD_CHARACTERS = "出场角色";
const FIELD_EMOTION = "情绪";
const FIELD_SUBTITLE = "副标题";
const FIELD_DUTY = "本幕职责";

const STRUCTURAL_PREFIX = new RegExp(
  `^(#|>|${FIELD_KIND}|${FIELD_LANE}|${FIELD_STEP}|${FIELD_ACT}|${FIELD_BEAT}|${FIELD_CHARACTERS}|${FIELD_EMOTION}|${FIELD_SUBTITLE}|${FIELD_DUTY}|- )`
);

const NODE_KINDS = new Set<BranchNode["kind"]>(["story", "choice", "merge", "ending"]);

function escapeSummaryLine(line: string): string {
  const escaped = String(line).replaceAll("\\", "\\\\").replaceAll("<!--", "<\\!--");
  return STRUCTURAL_PREFIX.test(escaped) ? `\\${escaped}` : escaped;
}

function serializeSummary(summary: string): string[] {
  return String(summary)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => escapeSummaryLine(line));
}

function matchField(trimmed: string, label: string): string | null {
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  const colon = rest.match(/^\s*[:：]\s*([\s\S]*)$/);
  return colon ? colon[1] : null;
}

function parseCharacterNames(value: string): string[] {
  return value
    .split("、")
    .map((name) => unescapeDocumentText(name).trim())
    .filter(Boolean);
}

function normalizeRefKey(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

function baseRefKeyFromNodeId(nodeId: string): string {
  const stripped = nodeId.replace(/^node-?/, "") || nodeId;
  const safe = stripped.replace(/\s/g, "");
  return `@${safe || "node"}`;
}

export function allocateNodeRefKeys(nodes: BranchNode[]): Map<string, string> {
  const sorted = [...nodes].sort(
    (a, b) => a.step - b.step || a.lane - b.lane || a.id.localeCompare(b.id)
  );
  const refByNodeId = new Map<string, string>();
  const usedRefKeys = new Set<string>();

  sorted.forEach((node) => {
    const base = baseRefKeyFromNodeId(node.id);
    let refKey = base;
    if (usedRefKeys.has(refKey)) {
      let suffix = 2;
      while (usedRefKeys.has(`${base}-${suffix}`)) {
        suffix += 1;
      }
      refKey = `${base}-${suffix}`;
    }
    usedRefKeys.add(refKey);
    refByNodeId.set(node.id, refKey);
  });

  return refByNodeId;
}

function refKeyFromNodeId(nodeId: string, refByNodeId: Map<string, string>, index: number): string {
  return refByNodeId.get(nodeId) || `@n${index + 1}`;
}

const NODE_FIELD_LABELS = [FIELD_KIND, FIELD_LANE, FIELD_STEP, FIELD_ACT] as const;

function looksLikeFieldWithoutColon(trimmed: string, label: string): boolean {
  if (!trimmed.startsWith(label)) return false;
  return matchField(trimmed, label) === null;
}

function parseNonNegativeInt(
  raw: string,
  fieldLabel: string,
  lineNumber: number,
  issues: DocumentIssue[]
): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    issues.push({ message: `「${fieldLabel}」必须是非负整数`, line: lineNumber });
    return null;
  }
  return Number(trimmed);
}

function sortedBranchNodes(canvas: BranchCanvas): BranchNode[] {
  return [...canvas.nodes].sort(
    (a, b) => a.step - b.step || a.lane - b.lane || a.id.localeCompare(b.id)
  );
}

function resolveBranchCanvasProject(
  document: WorkspaceDocument,
  context: BranchCanvasDocumentContext
): Project | GameProject {
  if (context.projectKind === "game") {
    const project = document.gameProjects.find((candidate) => candidate.id === context.projectId);
    if (!project) throw new Error(`游戏项目 ${context.projectId} 不存在`);
    return project;
  }
  const project = document.projects.find((candidate) => candidate.id === context.projectId);
  if (!project) throw new Error(`作品 ${context.projectId} 不存在`);
  return project;
}

function branchCanvasById(
  document: WorkspaceDocument,
  context: BranchCanvasDocumentContext
): { project: Project | GameProject; canvas: BranchCanvas } {
  const project = resolveBranchCanvasProject(document, context);
  const canvas = project.canvases.find((candidate) => candidate.id === context.canvasId);
  if (!canvas) throw new Error(`画布 ${context.canvasId} 不存在`);
  if (canvas.type !== "branch") throw new Error("只有分支画布支持分支文档模式回写");
  return { project, canvas };
}

function ensureActCapacities(canvas: BranchCanvas) {
  const counts = Array.from({ length: canvas.acts.length }, () => 0);
  canvas.nodes.forEach((node) => {
    if (Number.isInteger(node.act) && node.act >= 0 && node.act < counts.length) {
      counts[node.act] += 1;
    }
  });
  canvas.acts.forEach((act, index) => {
    act.capacity = Math.max(1, Number(act.capacity) || 1, counts[index]);
  });
}

function hasCycle(nodeIds: Set<string>, edges: Array<{ from: string; to: string }>): boolean {
  return findCycleEdge(nodeIds, edges) !== null;
}

function findCycleEdge(
  nodeIds: Set<string>,
  edges: Array<{ from: string; to: string }>
): { from: string; to: string } | null {
  const adjacency = new Map<string, string[]>();
  for (const nodeId of nodeIds) adjacency.set(nodeId, []);
  for (const edge of edges) {
    if (nodeIds.has(edge.from) && nodeIds.has(edge.to)) {
      adjacency.get(edge.from)?.push(edge.to);
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  let cycleEdge: { from: string; to: string } | null = null;

  const visit = (nodeId: string): boolean => {
    if (visiting.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    visiting.add(nodeId);
    for (const target of adjacency.get(nodeId) || []) {
      if (visit(target)) {
        if (!cycleEdge) cycleEdge = { from: nodeId, to: target };
        return true;
      }
    }
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  };

  for (const nodeId of nodeIds) {
    if (visit(nodeId)) break;
  }
  return cycleEdge;
}

export function serializeBranchCanvasDocument(
  project: Project | GameProject,
  canvas: BranchCanvas
): string {
  const lines: string[] = [`# ${escapeDocumentText(project.name)}`];
  if (project.logline && project.logline.trim()) {
    lines.push(`> ${escapeDocumentText(project.logline)}`);
  }
  lines.push("");

  canvas.acts.forEach((act, actIndex) => {
    const actNumber = String(actIndex + 1).padStart(2, "0");
    lines.push(`## ACT ${actNumber} · ${escapeDocumentText(act.title)} <!--act:${actIndex}-->`);
    if (act.subtitle && act.subtitle.trim()) {
      lines.push(`${FIELD_SUBTITLE}: ${escapeDocumentText(act.subtitle)}`);
    }
    if (act.description && act.description.trim()) {
      lines.push(`${FIELD_DUTY}: ${escapeDocumentText(act.description)}`);
    }
    lines.push("");
  });

  const nodes = sortedBranchNodes(canvas);
  const refByNodeId = allocateNodeRefKeys(nodes);

  lines.push(SECTION_BRANCH);
  lines.push("");

  nodes.forEach((node, index) => {
    const refKey = refKeyFromNodeId(node.id, refByNodeId, index);
    lines.push(`### ${refKey} <!--node:${node.id}-->`);
    lines.push(`${FIELD_KIND}: ${node.kind}`);
    lines.push(`${FIELD_LANE}: ${node.lane}`);
    lines.push(`${FIELD_STEP}: ${node.step}`);
    lines.push(`${FIELD_ACT}: ${node.act}`);
    lines.push("");

    const block = project.storyBlocks.find((candidate) => candidate.id === node.blockId);
    if (!block) return;
    lines.push(`#### ${escapeDocumentText(block.title)} <!--block:${block.id}-->`);
    lines.push("");
    if (block.summary && block.summary.trim()) {
      serializeSummary(block.summary).forEach((summaryLine) => lines.push(summaryLine));
      lines.push("");
    }
    const names = resolveCharacterNames(project as Project, block.characters);
    lines.push(`${FIELD_BEAT}: ${escapeDocumentText(block.theory)}`);
    lines.push(`${FIELD_CHARACTERS}: ${names.map((name) => escapeDocumentText(name)).join("、")}`);
    lines.push(`${FIELD_EMOTION}: ${clampEmotion(block.emotion)}`);
    if (block.notes && block.notes.trim()) {
      lines.push("");
      String(block.notes)
        .split("\n")
        .forEach((noteLine) => lines.push(`> ${escapeDocumentText(noteLine)}`));
    }
    lines.push("");
  });

  lines.push(SECTION_EDGES);
  const sortedEdges = [...canvas.edges].sort(
    (a, b) =>
      (refByNodeId.get(a.from) || a.from).localeCompare(refByNodeId.get(b.from) || b.from) ||
      (refByNodeId.get(a.to) || a.to).localeCompare(refByNodeId.get(b.to) || b.to) ||
      a.id.localeCompare(b.id)
  );
  sortedEdges.forEach((edge) => {
    const fromRef = refByNodeId.get(edge.from) || `@${edge.from}`;
    const toRef = refByNodeId.get(edge.to) || `@${edge.to}`;
    const labelPart = edge.label?.trim() ? ` [标签: ${escapeDocumentText(edge.label)}]` : "";
    lines.push(`- ${fromRef} -> ${toRef}${labelPart} <!--edge:${edge.id}-->`);
  });
  lines.push("");

  lines.push(SECTION_ACT_BREAKS);
  lines.push(canvas.actBreaks.length ? canvas.actBreaks.join(", ") : "无");
  lines.push("");

  lines.push(SECTION_ROUTES);
  const routeEntries = Object.entries(canvas.routeSelections || {}).sort(([a], [b]) =>
    (refByNodeId.get(a) || a).localeCompare(refByNodeId.get(b) || b)
  );
  if (!routeEntries.length) {
    lines.push("无");
  } else {
    routeEntries.forEach(([nodeId, edgeId]) => {
      const nodeRef = refByNodeId.get(nodeId) || `@${nodeId}`;
      lines.push(`- ${nodeRef}: ${edgeId}`);
    });
  }
  lines.push("");

  return `${lines.join("\n").trim()}\n`;
}

interface WorkingBlock {
  id?: string;
  title: string;
  summaryLines: string[];
  summaryDone: boolean;
  theory: string;
  emotion: number;
  characterNames: string[];
  notesLines: string[];
  sourceLine?: number;
}

interface WorkingNode {
  id?: string;
  refKey: string;
  kind: BranchNode["kind"];
  lane: number;
  step: number;
  act: number;
  blockData: WorkingBlock | null;
  sourceLine: number;
}

function validateBranchDocumentStructure(doc: ParsedBranchCanvasDocument, issues: DocumentIssue[]) {
  const refKeyLines = new Map<string, number[]>();
  doc.nodes.forEach((node) => {
    const lines = refKeyLines.get(node.refKey) || [];
    lines.push(node.sourceLine);
    refKeyLines.set(node.refKey, lines);
  });
  refKeyLines.forEach((lines, refKey) => {
    if (lines.length > 1) {
      lines.slice(1).forEach((line) => {
        issues.push({ message: `引用键 ${refKey} 重复`, line });
      });
    }
  });

  const refSet = new Set(doc.nodes.map((node) => node.refKey));
  doc.edges.forEach((edge, index) => {
    if (!refSet.has(edge.fromRef)) {
      issues.push({
        message: `连线 ${index + 1} 的来源节点 ${edge.fromRef} 不存在`,
        line: edge.sourceLine
      });
    }
    if (!refSet.has(edge.toRef)) {
      issues.push({
        message: `连线 ${index + 1} 的目标节点 ${edge.toRef} 不存在`,
        line: edge.sourceLine
      });
    }
    if (edge.fromRef === edge.toRef) {
      issues.push({
        message: `连线 ${edge.fromRef} -> ${edge.toRef} 不能自连接`,
        line: edge.sourceLine
      });
    }
  });

  const edgePairs = new Map<string, number>();
  doc.edges.forEach((edge) => {
    const key = `${edge.fromRef}->${edge.toRef}`;
    if (edgePairs.has(key)) {
      issues.push({ message: `重复连线 ${edge.fromRef} -> ${edge.toRef}`, line: edge.sourceLine });
    }
    edgePairs.set(key, edge.sourceLine);
  });

  const maxAct = Math.max(0, doc.acts.length - 1);
  doc.nodes.forEach((node) => {
    if (!Number.isInteger(node.act) || node.act < 0 || node.act > maxAct) {
      issues.push({ message: `节点 ${node.refKey} 的幕索引无效`, line: node.sourceLine });
    }
    if (!node.block?.title) {
      issues.push({
        message: `节点 ${node.refKey} 缺少剧情块标题`,
        line: node.block?.sourceLine ?? node.sourceLine
      });
    }
  });

  if (doc.nodes.length && doc.edges.length) {
    const refToTempId = new Map(doc.nodes.map((node, index) => [node.refKey, `temp-${index}`]));
    const tempEdges = doc.edges
      .filter((edge) => refToTempId.has(edge.fromRef) && refToTempId.has(edge.toRef))
      .map((edge) => ({
        from: refToTempId.get(edge.fromRef) || "",
        to: refToTempId.get(edge.toRef) || "",
        sourceLine: edge.sourceLine,
        fromRef: edge.fromRef,
        toRef: edge.toRef
      }));
    const cycleEdge = findCycleEdge(
      new Set(refToTempId.values()),
      tempEdges.map((edge) => ({ from: edge.from, to: edge.to }))
    );
    if (cycleEdge) {
      const matched = tempEdges.find(
        (edge) =>
          refToTempId.get(edge.fromRef) === cycleEdge.from &&
          refToTempId.get(edge.toRef) === cycleEdge.to
      );
      issues.push({
        message: "分支图包含环路",
        line: matched?.sourceLine ?? doc.edges[doc.edges.length - 1]?.sourceLine ?? 1
      });
    }
  }

  const edgeIdSet = new Set(
    doc.edges.map((edge) => edge.id).filter((id): id is string => Boolean(id))
  );
  const edgeRefByPair = new Map(
    doc.edges.map((edge) => [`${edge.fromRef}->${edge.toRef}`, edge.id || ""])
  );

  doc.routeSelections.forEach((selection) => {
    if (!refSet.has(selection.nodeRef)) {
      issues.push({
        message: `路线选择引用了未知节点 ${selection.nodeRef}`,
        line: selection.sourceLine
      });
      return;
    }
    const edgeRef = selection.edgeRef.trim();
    let edgeId = edgeRef;
    const pairMatch = edgeRef.match(/^(@\S+)\s*->\s*(@\S+)$/);
    if (pairMatch) {
      edgeId = edgeRefByPair.get(`${pairMatch[1]}->${pairMatch[2]}`) || "";
    }
    const pairResolved =
      pairMatch && edgeRefByPair.has(`${pairMatch[1]}->${pairMatch[2]}`);
    if ((!edgeId || !edgeIdSet.has(edgeId)) && !pairResolved) {
      issues.push({
        message: `节点 ${selection.nodeRef} 的路线选择无效`,
        line: selection.sourceLine
      });
    }
  });
}

export function parseBranchCanvasDocument(markdown: string): {
  doc: ParsedBranchCanvasDocument;
  issues: BranchCanvasParseIssue[];
} {
  const issues: DocumentIssue[] = [];
  const doc: ParsedBranchCanvasDocument = {
    acts: [],
    actBreaks: [],
    nodes: [],
    edges: [],
    routeSelections: []
  };

  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  let sawTitle = false;
  let firstActSeen = false;
  let currentActIndex: number | null = null;
  let currentNode: WorkingNode | null = null;
  let currentBlock: WorkingBlock | null = null;
  let section: "header" | "branch" | "edges" | "actBreaks" | "routes" = "header";
  const loglineParts: string[] = [];

  const flushBlock = () => {
    if (!currentBlock || !currentNode) return;
    currentNode.blockData = currentBlock;
    currentBlock = null;
  };

  const flushNode = () => {
    flushBlock();
    if (!currentNode) return;
    const blockSource = currentNode.blockData;
    doc.nodes.push({
      id: currentNode.id,
      refKey: currentNode.refKey,
      kind: currentNode.kind,
      lane: currentNode.lane,
      step: currentNode.step,
      act: currentNode.act,
      sourceLine: currentNode.sourceLine,
      block: {
        id: blockSource?.id,
        title: blockSource?.title || "",
        summary: blockSource?.summaryLines.join("\n") || "",
        theory: blockSource?.theory || "",
        emotion: blockSource?.emotion ?? 0,
        characterNames: blockSource?.characterNames || [],
        notes: blockSource?.notesLines.join("\n") || "",
        sourceLine: blockSource?.sourceLine
      }
    });
    currentNode = null;
  };

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    if (trimmed === SECTION_BRANCH) {
      flushNode();
      section = "branch";
      continue;
    }
    if (trimmed === SECTION_EDGES) {
      flushNode();
      section = "edges";
      continue;
    }
    if (trimmed === SECTION_ACT_BREAKS) {
      flushNode();
      section = "actBreaks";
      continue;
    }
    if (trimmed === SECTION_ROUTES) {
      flushNode();
      section = "routes";
      continue;
    }

    if (section === "edges") {
      if (!trimmed || trimmed.startsWith("#")) continue;
      const edgeMatch = trimmed.match(
        /^-\s*(@\S+)\s*->\s*(@\S+)(?:\s*\[标签:\s*([\s\S]*?)\])?\s*(?:<!--edge:([^>]*)-->)?$/
      );
      if (!edgeMatch) {
        issues.push({ message: `连线格式无效：${trimmed}`, line: lineNumber });
        continue;
      }
      doc.edges.push({
        id: edgeMatch[4]?.trim() || undefined,
        fromRef: normalizeRefKey(edgeMatch[1]),
        toRef: normalizeRefKey(edgeMatch[2]),
        label: edgeMatch[3] ? unescapeDocumentText(edgeMatch[3].trim()) : "",
        sourceLine: lineNumber
      });
      const edgeId = doc.edges[doc.edges.length - 1]?.id;
      if (edgeId && !rejectUnsafeDocumentId(edgeId, "连线 ID", lineNumber, issues)) {
        doc.edges.pop();
      }
      continue;
    }

    if (section === "actBreaks") {
      if (!trimmed || trimmed === "无") continue;
      const parts = trimmed.split(",").map((part) => part.trim()).filter(Boolean);
      const breaks: number[] = [];
      let actBreaksValid = true;
      for (const part of parts) {
        if (!/^\d+$/.test(part)) {
          issues.push({ message: `幕分割线包含无效值「${part}」`, line: lineNumber });
          actBreaksValid = false;
        } else {
          breaks.push(Number(part));
        }
      }
      if (actBreaksValid) {
        doc.actBreaks = breaks;
      }
      continue;
    }

    if (section === "routes") {
      if (!trimmed || trimmed === "无") continue;
      const routeMatch = trimmed.match(/^-\s*(@\S+)\s*:\s*(.+)$/);
      if (!routeMatch) {
        issues.push({ message: `路线选择格式无效：${trimmed}`, line: lineNumber });
        continue;
      }
      doc.routeSelections.push({
        nodeRef: normalizeRefKey(routeMatch[1]),
        edgeRef: routeMatch[2].trim(),
        sourceLine: lineNumber
      });
      continue;
    }

    if (section === "header" && trimmed === "#") {
      issues.push({ message: "作品标题不能为空", line: lineNumber });
      doc.logline = undefined;
      sawTitle = true;
      continue;
    }

    if (section === "header" && trimmed.match(/^#\s+(.*)$/)) {
      const titleMatch = trimmed.match(/^#\s+(.*)$/);
      const title = unescapeDocumentText(titleMatch?.[1]?.trim() || "");
      if (!title) {
        issues.push({ message: "作品标题不能为空", line: lineNumber });
      } else {
        doc.projectName = title;
      }
      doc.logline = undefined;
      sawTitle = true;
      continue;
    }

    if (section === "header" && trimmed.startsWith("## ACT")) {
      flushNode();
      firstActSeen = true;
      const headerText = trimmed.replace(/^##\s+/, "");
      const marker = headerText.match(/<!--act:(\d+)-->/);
      const withoutMarker = headerText.replace(/<!--act:\d+-->/, "").trim();
      const titlePart = withoutMarker.match(/^ACT\s+\d+\s*·\s*([\s\S]*)$/);
      const actTitle = unescapeDocumentText((titlePart ? titlePart[1] : withoutMarker).trim());
      if (!marker) {
        issues.push({ message: `幕「${actTitle}」缺少 <!--act:N--> 标记`, line: lineNumber });
        currentActIndex = doc.acts.length;
      } else {
        currentActIndex = Number(marker[1]);
      }
      doc.acts.push({ index: currentActIndex, title: actTitle });
      continue;
    }

    const nodeHeaderMatch =
      section === "branch" ? trimmed.match(/^###\s+(@\S+)\s*(?:<!--node:([^>]*)-->)?$/) : null;
    if (nodeHeaderMatch) {
      flushNode();
      const refKey = normalizeRefKey(nodeHeaderMatch[1]);
      const nodeId = nodeHeaderMatch[2]?.trim() || undefined;
      if (nodeId && !rejectUnsafeDocumentId(nodeId, "节点 ID", lineNumber, issues)) {
        continue;
      }
      currentNode = {
        id: nodeId,
        refKey,
        kind: "story",
        lane: 0,
        step: 0,
        act: currentActIndex ?? 0,
        blockData: null,
        sourceLine: lineNumber
      };
      continue;
    }

    const blockHeaderMatch =
      section === "branch" && currentNode ? trimmed.match(/^####\s+(.*)$/) : null;
    if (blockHeaderMatch) {
      flushBlock();
      const headerText = blockHeaderMatch[1];
      const marker = headerText.match(/<!--block:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--block:[^>]*-->/, "").trim();
      const blockTitle = unescapeDocumentText(withoutMarker);
      const parsedBlockId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      if (
        parsedBlockId &&
        !rejectUnsafeDocumentId(parsedBlockId, "剧情块 ID", lineNumber, issues)
      ) {
        continue;
      }
      currentBlock = {
        id: parsedBlockId,
        title: blockTitle,
        summaryLines: [],
        summaryDone: false,
        theory: "",
        emotion: 0,
        characterNames: [],
        notesLines: [],
        sourceLine: lineNumber
      };
      continue;
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      if (currentBlock) {
        currentBlock.summaryDone = true;
        currentBlock.notesLines.push(unescapeDocumentText(quoteMatch[1]));
      } else if (!firstActSeen) {
        loglineParts.push(unescapeDocumentText(quoteMatch[1]));
      }
      continue;
    }

    if (currentNode && !currentBlock) {
      let missingColon = false;
      for (const label of NODE_FIELD_LABELS) {
        if (looksLikeFieldWithoutColon(trimmed, label)) {
          issues.push({ message: `「${label}」缺少冒号`, line: lineNumber });
          missingColon = true;
          break;
        }
      }
      if (missingColon) continue;
      const kind = matchField(trimmed, FIELD_KIND);
      if (kind !== null) {
        const parsedKind = kind.trim() as BranchNode["kind"];
        if (!NODE_KINDS.has(parsedKind)) {
          issues.push({ message: `节点 ${currentNode.refKey} 的类型无效：${parsedKind}`, line: lineNumber });
        } else {
          currentNode.kind = parsedKind;
        }
        continue;
      }
      const lane = matchField(trimmed, FIELD_LANE);
      if (lane !== null) {
        const parsed = parseNonNegativeInt(lane, FIELD_LANE, lineNumber, issues);
        if (parsed !== null) currentNode.lane = parsed;
        continue;
      }
      const step = matchField(trimmed, FIELD_STEP);
      if (step !== null) {
        const parsed = parseNonNegativeInt(step, FIELD_STEP, lineNumber, issues);
        if (parsed !== null) currentNode.step = parsed;
        continue;
      }
      const act = matchField(trimmed, FIELD_ACT);
      if (act !== null) {
        const parsed = parseNonNegativeInt(act, FIELD_ACT, lineNumber, issues);
        if (parsed !== null) {
          const maxAct = Math.max(0, doc.acts.length - 1);
          if (parsed > maxAct) {
            issues.push({
              message: `节点 ${currentNode.refKey} 的幕索引 ${parsed} 超出范围（0-${maxAct}）`,
              line: lineNumber
            });
          } else {
            currentNode.act = parsed;
          }
        }
        continue;
      }
      if (trimmed) {
        issues.push({ message: `无法识别的结构行：${trimmed}`, line: lineNumber });
        continue;
      }
    }

    if (currentBlock) {
      const beat = matchField(trimmed, FIELD_BEAT);
      if (beat !== null) {
        currentBlock.summaryDone = true;
        currentBlock.theory = unescapeDocumentText(beat.trim());
        continue;
      }
      const characters = matchField(trimmed, FIELD_CHARACTERS);
      if (characters !== null) {
        currentBlock.summaryDone = true;
        currentBlock.characterNames = parseCharacterNames(characters);
        continue;
      }
      const emotion = matchField(trimmed, FIELD_EMOTION);
      if (emotion !== null) {
        currentBlock.summaryDone = true;
        currentBlock.emotion = clampEmotion(Number(emotion.trim()));
        continue;
      }
    }

    if (currentNode === null && currentActIndex !== null && section === "header") {
      const subtitle = matchField(trimmed, FIELD_SUBTITLE);
      if (subtitle !== null) {
        const act = doc.acts[doc.acts.length - 1];
        if (act) act.subtitle = unescapeDocumentText(subtitle.trim());
        continue;
      }
      const duty = matchField(trimmed, FIELD_DUTY);
      if (duty !== null) {
        const act = doc.acts[doc.acts.length - 1];
        if (act) act.description = unescapeDocumentText(duty.trim());
        continue;
      }
    }

    if (!trimmed) continue;

    if (currentBlock && !currentBlock.summaryDone) {
      currentBlock.summaryLines.push(unescapeDocumentText(line));
    }
  }

  flushNode();

  if (!sawTitle) {
    issues.push({ message: "文档缺少作品标题（应以 # 开头）", line: 1 });
  }
  if (loglineParts.length) {
    doc.logline = loglineParts.join("\n");
  }

  validateBranchDocumentStructure(doc, issues);

  return { doc, issues };
}

function applyBranchCanvasDocument(
  workspaceDoc: WorkspaceDocument,
  context: BranchCanvasDocumentContext,
  doc: ParsedBranchCanvasDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const { project, canvas } = branchCanvasById(workspaceDoc, context);

  if (doc.projectName !== undefined) {
    project.name = doc.projectName;
  }
  project.logline = doc.logline ?? "";

  doc.acts.forEach((actEntry) => {
    const act = canvas.acts[actEntry.index];
    if (!act) return;
    if (actEntry.title !== undefined) act.title = actEntry.title;
    act.subtitle = actEntry.subtitle ?? "";
    act.description = actEntry.description ?? "";
  });

  const nameToId = new Map(project.characters.map((character) => [character.name, character.id]));
  const blocksById = new Map(project.storyBlocks.map((block) => [block.id, block]));
  const refToNodeId = new Map<string, string>();
  const refToBlockId = new Map<string, string>();
  let newBlockCounter = 0;
  let newNodeCounter = 0;

  doc.nodes.forEach((entry) => {
    const blockEntry = entry.block;
    const characterIds: string[] = [];
    let hasUnknownName = false;
    blockEntry.characterNames.forEach((name) => {
      const id = nameToId.get(name);
      if (id) {
        if (!characterIds.includes(id)) characterIds.push(id);
      } else if (name) {
        hasUnknownName = true;
      }
    });

    let block: StoryBlock | undefined = blockEntry.id ? blocksById.get(blockEntry.id) : undefined;
    if (block) {
      block.title = blockEntry.title;
      block.summary = blockEntry.summary;
      block.theory = blockEntry.theory;
      block.emotion = blockEntry.emotion;
      block.characters = characterIds;
      block.notes = blockEntry.notes;
      if (hasUnknownName) block.characterDisplay = blockEntry.characterNames.join("、");
      else delete block.characterDisplay;
    } else {
      const id = `block-${Date.now().toString(36)}-${(newBlockCounter += 1)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      block = {
        id,
        title: blockEntry.title,
        summary: blockEntry.summary,
        characters: characterIds,
        emotion: blockEntry.emotion,
        theory: blockEntry.theory,
        notes: blockEntry.notes
      };
      if (hasUnknownName) block.characterDisplay = blockEntry.characterNames.join("、");
      project.storyBlocks.push(block);
      blocksById.set(id, block);
    }

    const nodeId =
      entry.id ||
      `node-${Date.now().toString(36)}-${(newNodeCounter += 1)}-${Math.random().toString(36).slice(2, 8)}`;
    refToNodeId.set(entry.refKey, nodeId);
    refToBlockId.set(entry.refKey, block.id);
  });

  const nodes: BranchNode[] = doc.nodes.map((entry) => ({
    id: refToNodeId.get(entry.refKey) || entry.id || "",
    blockId: refToBlockId.get(entry.refKey) || entry.block.id || "",
    kind: entry.kind,
    lane: entry.lane,
    step: entry.step,
    act: entry.act
  }));

  const nodeIds = new Set(nodes.map((node) => node.id));
  let newEdgeCounter = 0;
  const edges: BranchEdge[] = doc.edges.map((entry) => ({
    id:
      entry.id ||
      `edge-${Date.now().toString(36)}-${(newEdgeCounter += 1)}-${Math.random().toString(36).slice(2, 8)}`,
    from: refToNodeId.get(entry.fromRef) || "",
    to: refToNodeId.get(entry.toRef) || "",
    label: entry.label
  }));

  for (const edge of edges) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
      throw new Error("连线引用了不存在的节点");
    }
    if (edge.from === edge.to) {
      throw new Error("节点不能连接到自身");
    }
  }
  const edgePairSet = new Set<string>();
  for (const edge of edges) {
    const key = `${edge.from}->${edge.to}`;
    if (edgePairSet.has(key)) throw new Error("存在重复连线");
    edgePairSet.add(key);
  }
  if (hasCycle(nodeIds, edges)) {
    throw new Error("分支图包含环路");
  }

  const edgeRefByPair = new Map(
    doc.edges.map((entry, index) => [`${entry.fromRef}->${entry.toRef}`, edges[index]?.id || ""])
  );
  const routeSelections: Record<string, string> = {};
  doc.routeSelections.forEach((selection) => {
    const nodeId = refToNodeId.get(selection.nodeRef);
    if (!nodeId) throw new Error(`路线选择引用了未知节点 ${selection.nodeRef}`);
    let edgeId = selection.edgeRef.trim();
    const pairMatch = edgeId.match(/^(@\S+)\s*->\s*(@\S+)$/);
    if (pairMatch) {
      edgeId = edgeRefByPair.get(`${pairMatch[1]}->${pairMatch[2]}`) || "";
    }
    const edge = edges.find((candidate) => candidate.id === edgeId);
    if (!edge || edge.from !== nodeId) {
      throw new Error(`节点 ${selection.nodeRef} 的路线选择无效`);
    }
    routeSelections[nodeId] = edgeId;
  });

  canvas.nodes = nodes;
  canvas.edges = edges;
  canvas.actBreaks = [...doc.actBreaks];
  canvas.routeSelections = routeSelections;

  compactBranchLayout(canvas);
  normalizeBranchActBreaks(canvas, canvas.actBreaks.length > 0 ? false : true);
  ensureActCapacities(canvas);
  canvas.updatedAt = now;
  project.updatedAt = now;

  return workspaceDoc;
}

export const branchCanvasTarget: DocumentTarget<
  ParsedBranchCanvasDocument,
  BranchCanvasDocumentContext
> = {
  kind: "branch-canvas",
  serialize(workspaceDoc, context) {
    const { project, canvas } = branchCanvasById(workspaceDoc, context);
    return serializeBranchCanvasDocument(project, canvas);
  },
  parse(markdown, _context?) {
    return parseBranchCanvasDocument(markdown);
  },
  apply(workspaceDoc, context, doc) {
    return applyBranchCanvasDocument(workspaceDoc, context, doc);
  }
};

registerDocumentTarget(branchCanvasTarget);
