import { compactBranchLayout, normalizeBranchActBreaks } from "../domain/branch-layout";
import { validateWorkspaceDocument } from "../domain/invariants";
import type {
  BranchCanvas,
  BranchNode,
  Character,
  LinearCanvas,
  NarrativeCanvas,
  Project,
  StoryBlock,
  WorkspaceDocument
} from "../domain/types";
import type {
  AiGeneratedBeat,
  AiGeneratedCharacter,
  AiOptimizationInput,
  AiOptimizationResult,
  AiOptimizationScope,
  AiOptimizedItem,
  AiSourceItem
} from "./types";

const CHARACTER_COLORS = [
  "#6e89ae",
  "#9b78b5",
  "#c27868",
  "#749d7a",
  "#b58b45",
  "#6f9e9c",
  "#9a7187"
];

function selectedBranchPath(canvas: BranchCanvas): {
  nodes: BranchNode[];
  edges: BranchCanvas["edges"];
} {
  if (!canvas.nodes.length) return { nodes: [], edges: [] };
  const incoming = new Set(canvas.edges.map((edge) => edge.to));
  let current =
    [...canvas.nodes]
      .filter((node) => !incoming.has(node.id))
      .sort((a, b) => a.step - b.step || a.lane - b.lane)[0] || canvas.nodes[0];
  const nodes: BranchNode[] = [];
  const edges: BranchCanvas["edges"] = [];
  const visited = new Set<string>();

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    nodes.push(current);
    const outgoing = canvas.edges
      .filter((edge) => edge.from === current.id)
      .sort((a, b) => {
        const nodeA = canvas.nodes.find((node) => node.id === a.to);
        const nodeB = canvas.nodes.find((node) => node.id === b.to);
        return (nodeA?.lane || 0) - (nodeB?.lane || 0);
      });
    if (!outgoing.length) break;
    const edge =
      outgoing.find((candidate) => candidate.id === canvas.routeSelections[current.id]) ||
      outgoing[0];
    edges.push(edge);
    const next = canvas.nodes.find((node) => node.id === edge.to);
    if (!next) break;
    current = next;
  }
  return { nodes, edges };
}

function sourceItem(
  project: Project,
  id: string,
  blockId: string,
  actIndex: number,
  node?: BranchNode
): AiSourceItem {
  const block = project.storyBlocks.find((candidate) => candidate.id === blockId);
  if (!block) throw new Error(`来源剧情块 ${blockId} 不存在`);
  return {
    id,
    blockId,
    title: block.title || "",
    summary: block.summary || "",
    characterIds: [...(block.characters || [])],
    characterNames: (block.characters || [])
      .map((characterId) => project.characters.find((character) => character.id === characterId)?.name)
      .filter((name): name is string => Boolean(name)),
    emotion: Number(block.emotion || 0),
    emotionLabel: block.emotionLabel || "",
    theory: block.theory || "未标记",
    notes: block.notes || "",
    actIndex,
    nodeKind: node?.kind,
    lane: node?.lane,
    step: node?.step
  };
}

export function createAiOptimizationInput(
  project: Project,
  canvas: NarrativeCanvas,
  requestedScope: AiOptimizationScope
): AiOptimizationInput {
  let scope: AiOptimizationScope = canvas.type === "linear" ? "linear" : requestedScope;
  if (canvas.type === "branch" && scope === "linear") scope = "branch-full";

  let items: AiSourceItem[] = [];
  let edges: BranchCanvas["edges"] = [];
  let routeSelections: Record<string, string> = {};

  if (canvas.type === "linear") {
    items = [...canvas.placements]
      .sort((a, b) => a.order - b.order)
      .map((placement) =>
        sourceItem(project, placement.id, placement.blockId, placement.act)
      );
  } else if (scope === "branch-path") {
    const path = selectedBranchPath(canvas);
    items = path.nodes.map((node) =>
      sourceItem(project, node.id, node.blockId, node.act, node)
    );
    edges = path.edges.map((edge) => ({ ...edge }));
  } else {
    items = [...canvas.nodes]
      .sort((a, b) => a.step - b.step || a.lane - b.lane)
      .map((node) => sourceItem(project, node.id, node.blockId, node.act, node));
    edges = canvas.edges.map((edge) => ({ ...edge }));
    routeSelections = { ...canvas.routeSelections };
  }

  if (!items.length) throw new Error("所选画布没有可优化的剧情内容");

  return {
    version: 1,
    projectId: project.id,
    projectName: project.name,
    logline: project.logline || "",
    sourceCanvasId: canvas.id,
    sourceCanvasName: canvas.name,
    sourceCanvasType: canvas.type,
    outputCanvasType: canvas.type === "branch" && scope === "branch-full" ? "branch" : "linear",
    scope,
    acts: structuredClone(canvas.acts),
    characters: project.characters.map((character) => ({
      id: character.id,
      name: character.name,
      role: character.role || "",
      goal: character.goal || "",
      conflict: character.conflict || "",
      arc: character.arc || ""
    })),
    items,
    edges,
    routeSelections
  };
}

function asObject(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(message);
  return value as Record<string, unknown>;
}

function cleanString(value: unknown, fallback = "", maxLength = 1000): string {
  return (typeof value === "string" ? value : fallback).trim().slice(0, maxLength);
}

function cleanCharacter(value: unknown): AiGeneratedCharacter {
  const source = asObject(value, "AI 角色格式无效");
  const key = cleanString(source.key, "", 80);
  const name = cleanString(source.name, "", 40);
  if (!key || !name) throw new Error("AI 角色缺少 key 或 name");
  return {
    key,
    name,
    role: cleanString(source.role, "", 100),
    goal: cleanString(source.goal, "", 240),
    conflict: cleanString(source.conflict, "", 360),
    arc: cleanString(source.arc, "", 360),
    sourceCharacterId: cleanString(source.sourceCharacterId, "", 120) || undefined
  };
}

function cleanBeat(value: unknown, actCount: number): AiGeneratedBeat {
  const source = asObject(value, "AI 剧情节拍格式无效");
  const key = cleanString(source.key, "", 100);
  const title = cleanString(source.title, "", 80);
  const summary = cleanString(source.summary, "", 1200);
  if (!key || !title || !summary) throw new Error("AI 剧情节拍缺少 key、标题或梗概");
  const emotion = Number(source.emotion);
  const actIndex = Number(source.actIndex);
  if (!Number.isInteger(emotion) || emotion < -5 || emotion > 5) {
    throw new Error(`剧情节拍“${title}”的情绪值必须是 -5 到 5 的整数`);
  }
  if (!Number.isInteger(actIndex) || actIndex < 0 || actIndex >= actCount) {
    throw new Error(`剧情节拍“${title}”的幕序号超出范围`);
  }
  return {
    key,
    title,
    summary,
    characterKeys: Array.isArray(source.characterKeys)
      ? source.characterKeys.map((key) => cleanString(key, "", 80)).filter(Boolean)
      : [],
    emotion,
    emotionLabel: cleanString(source.emotionLabel, "", 80),
    theory: cleanString(source.theory, "未标记", 100) || "未标记",
    notes: cleanString(source.notes, "", 1000),
    actIndex
  };
}

export function validateAiOptimizationResult(
  value: unknown,
  input: AiOptimizationInput
): AiOptimizationResult {
  const source = asObject(value, "AI 返回结果不是 JSON 对象");
  const characters = Array.isArray(source.characters)
    ? source.characters.map(cleanCharacter)
    : [];
  const characterKeys = new Set<string>();
  for (const character of characters) {
    if (characterKeys.has(character.key)) throw new Error(`AI 角色 key 重复：${character.key}`);
    characterKeys.add(character.key);
    if (
      character.sourceCharacterId &&
      !input.characters.some((candidate) => candidate.id === character.sourceCharacterId)
    ) {
      throw new Error(`AI 角色引用了不存在的原角色：${character.sourceCharacterId}`);
    }
  }

  if (!Array.isArray(source.items)) throw new Error("AI 返回结果缺少 items 数组");
  const items: AiOptimizedItem[] = source.items.map((value) => {
    const item = asObject(value, "AI 来源项格式无效");
    const sourceItemId = cleanString(item.sourceItemId, "", 120);
    if (!sourceItemId) throw new Error("AI 来源项缺少 sourceItemId");
    if (!Array.isArray(item.beats) || !item.beats.length) {
      throw new Error(`来源项 ${sourceItemId} 没有生成剧情节拍`);
    }
    return {
      sourceItemId,
      beats: item.beats.map((beat) => cleanBeat(beat, input.acts.length))
    };
  });

  const expectedIds = input.items.map((item) => item.id);
  const actualIds = items.map((item) => item.sourceItemId);
  const duplicates = actualIds.filter((id, index) => actualIds.indexOf(id) !== index);
  if (duplicates.length) throw new Error(`AI 重复输出了来源项：${[...new Set(duplicates)].join("、")}`);
  const missing = expectedIds.filter((id) => !actualIds.includes(id));
  const extra = actualIds.filter((id) => !expectedIds.includes(id));
  if (missing.length || extra.length) {
    throw new Error(
      [
        missing.length ? `缺少来源项：${missing.join("、")}` : "",
        extra.length ? `出现未知来源项：${extra.join("、")}` : ""
      ]
        .filter(Boolean)
        .join("；")
    );
  }

  const beatKeys = new Set<string>();
  for (const item of items) {
    for (const beat of item.beats) {
      if (beatKeys.has(beat.key)) throw new Error(`AI 剧情节拍 key 重复：${beat.key}`);
      beatKeys.add(beat.key);
      const unknownCharacters = beat.characterKeys.filter((key) => !characterKeys.has(key));
      if (unknownCharacters.length) {
        throw new Error(`剧情节拍“${beat.title}”引用了未知角色：${unknownCharacters.join("、")}`);
      }
    }
  }

  const itemOrder = new Map(expectedIds.map((id, index) => [id, index]));
  items.sort(
    (a, b) => (itemOrder.get(a.sourceItemId) || 0) - (itemOrder.get(b.sourceItemId) || 0)
  );
  return { version: 1, characters, items };
}

export function parseAiOptimizationResponse(
  content: string,
  input: AiOptimizationInput
): AiOptimizationResult {
  const trimmed = content.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  const firstBrace = withoutFence.indexOf("{");
  const lastBrace = withoutFence.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error("AI 没有返回可解析的 JSON");
  let parsed: unknown;
  try {
    parsed = JSON.parse(withoutFence.slice(firstBrace, lastBrace + 1));
  } catch {
    throw new Error("AI 返回的 JSON 格式不完整，请重试或调整 Prompt");
  }
  return validateAiOptimizationResult(parsed, input);
}

function uniqueId(prefix: string, used: Set<string>): string {
  let id = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  while (used.has(id)) id = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  used.add(id);
  return id;
}

function aiName(name: string): string {
  return /（AI优化）$/.test(name) ? name : `${name}（AI优化）`;
}

function uniqueCanvasName(project: Project): string {
  const base = "AI优化画布";
  if (!project.canvases.some((canvas) => canvas.name === base)) return base;
  let index = 2;
  while (project.canvases.some((canvas) => canvas.name === `${base} ${index}`)) index += 1;
  return `${base} ${index}`;
}

function ensureCapacities(canvas: NarrativeCanvas): void {
  const counts = Array.from({ length: canvas.acts.length }, () => 0);
  const assignments = canvas.type === "linear" ? canvas.placements : canvas.nodes;
  assignments.forEach((item) => {
    if (item.act >= 0 && item.act < counts.length) counts[item.act] += 1;
  });
  canvas.acts.forEach((act, index) => {
    act.capacity = Math.max(1, Number(act.capacity) || 1, counts[index]);
  });
}

export function applyAiOptimization(
  sourceDocument: WorkspaceDocument,
  input: AiOptimizationInput,
  rawResult: AiOptimizationResult,
  model: string
): WorkspaceDocument {
  const result = validateAiOptimizationResult(rawResult, input);
  const document = structuredClone(sourceDocument);
  const project = document.projects.find((candidate) => candidate.id === input.projectId);
  if (!project) throw new Error("AI 优化对应的作品不存在");
  const sourceCanvas = project.canvases.find((canvas) => canvas.id === input.sourceCanvasId);
  if (!sourceCanvas) throw new Error("AI 优化对应的来源画布不存在");

  const now = new Date().toISOString();
  const usedCharacterIds = new Set(project.characters.map((character) => character.id));
  const usedBlockIds = new Set(project.storyBlocks.map((block) => block.id));
  const usedCanvasIds = new Set(project.canvases.map((canvas) => canvas.id));
  const characterIdByKey = new Map<string, string>();

  result.characters.forEach((generated, index) => {
    const sourceCharacter = generated.sourceCharacterId
      ? project.characters.find((character) => character.id === generated.sourceCharacterId)
      : undefined;
    const id = uniqueId("character-ai", usedCharacterIds);
    characterIdByKey.set(generated.key, id);
    const character: Character = {
      id,
      name: aiName(generated.name || sourceCharacter?.name || "未命名角色"),
      short: (generated.name || sourceCharacter?.name || "角").trim().charAt(0) || "角",
      color: sourceCharacter?.color || CHARACTER_COLORS[index % CHARACTER_COLORS.length],
      role: generated.role || sourceCharacter?.role || "",
      goal: generated.goal || sourceCharacter?.goal || "",
      conflict: generated.conflict || sourceCharacter?.conflict || "",
      arc: generated.arc || sourceCharacter?.arc || "",
      aiOptimization: {
        sourceCanvasId: input.sourceCanvasId,
        sourceCharacterId: generated.sourceCharacterId
      }
    };
    project.characters.push(character);
  });

  const itemById = new Map(result.items.map((item) => [item.sourceItemId, item]));
  const sourceById = new Map(input.items.map((item) => [item.id, item]));
  const blockIdsBySourceItem = new Map<string, string[]>();

  input.items.forEach((sourceItem) => {
    const optimized = itemById.get(sourceItem.id);
    if (!optimized) throw new Error(`AI 优化结果缺少来源项 ${sourceItem.id}`);
    const blockIds = optimized.beats.map((beat) => {
      const id = uniqueId("block-ai", usedBlockIds);
      const block: StoryBlock = {
        id,
        title: beat.title,
        summary: beat.summary,
        characters: beat.characterKeys.map((key) => {
          const characterId = characterIdByKey.get(key);
          if (!characterId) throw new Error(`AI 角色 ${key} 没有完成映射`);
          return characterId;
        }),
        emotion: beat.emotion,
        emotionLabel: beat.emotionLabel,
        theory: beat.theory || "未标记",
        notes: beat.notes
          ? `【AI优化】${beat.notes}`
          : "【AI优化】由 AI 在不替换原稿的前提下重新拆分。",
        aiOptimization: {
          sourceCanvasId: input.sourceCanvasId,
          sourceBlockIds: [sourceItem.blockId],
          sourceItemId: sourceItem.id
        }
      };
      project.storyBlocks.push(block);
      return id;
    });
    blockIdsBySourceItem.set(sourceItem.id, blockIds);
  });

  const canvasId = uniqueId("canvas-ai", usedCanvasIds);
  const metadata = {
    sourceCanvasId: input.sourceCanvasId,
    scope: input.scope,
    model,
    createdAt: now
  };
  let canvas: NarrativeCanvas;

  if (input.outputCanvasType === "linear") {
    let order = 0;
    const placements: LinearCanvas["placements"] = [];
    input.items.forEach((sourceItem) => {
      const optimized = itemById.get(sourceItem.id);
      const blockIds = blockIdsBySourceItem.get(sourceItem.id) || [];
      optimized?.beats.forEach((beat, index) => {
        placements.push({
          id: uniqueId("placement-ai", new Set(placements.map((item) => item.id))),
          blockId: blockIds[index],
          act: beat.actIndex,
          order: order++
        });
      });
    });
    canvas = {
      id: canvasId,
      name: uniqueCanvasName(project),
      type: "linear",
      acts: structuredClone(input.acts),
      placements,
      createdAt: now,
      updatedAt: now,
      aiOptimization: metadata
    };
  } else {
    const nodes: BranchCanvas["nodes"] = [];
    const edges: BranchCanvas["edges"] = [];
    const chainBySource = new Map<string, { first: string; last: string }>();
    const usedNodeIds = new Set<string>();
    const usedEdgeIds = new Set<string>();

    input.items.forEach((sourceItem) => {
      const optimized = itemById.get(sourceItem.id);
      const blockIds = blockIdsBySourceItem.get(sourceItem.id) || [];
      if (!optimized) return;
      const chainNodeIds: string[] = [];
      optimized.beats.forEach((beat, beatIndex) => {
        const nodeId = uniqueId("node-ai", usedNodeIds);
        chainNodeIds.push(nodeId);
        const isFirst = beatIndex === 0;
        const isLast = beatIndex === optimized.beats.length - 1;
        let kind: BranchNode["kind"] = "story";
        if (isFirst && isLast) kind = sourceItem.nodeKind || "story";
        else if (isFirst && sourceItem.nodeKind === "merge") kind = "merge";
        else if (isLast && sourceItem.nodeKind === "choice") kind = "choice";
        else if (isLast && sourceItem.nodeKind === "ending") kind = "ending";
        nodes.push({
          id: nodeId,
          blockId: blockIds[beatIndex],
          kind,
          lane: sourceItem.lane || 0,
          step: (sourceItem.step || 0) + beatIndex,
          act: beat.actIndex
        });
      });
      chainNodeIds.slice(1).forEach((nodeId, index) => {
        edges.push({
          id: uniqueId("edge-ai-chain", usedEdgeIds),
          from: chainNodeIds[index],
          to: nodeId,
          label: ""
        });
      });
      chainBySource.set(sourceItem.id, {
        first: chainNodeIds[0],
        last: chainNodeIds[chainNodeIds.length - 1]
      });
    });

    const edgeIdMap = new Map<string, string>();
    input.edges.forEach((sourceEdge) => {
      const from = chainBySource.get(sourceEdge.from)?.last;
      const to = chainBySource.get(sourceEdge.to)?.first;
      if (!from || !to) throw new Error(`无法恢复分支连线 ${sourceEdge.id}`);
      const edgeId = uniqueId("edge-ai", usedEdgeIds);
      edgeIdMap.set(sourceEdge.id, edgeId);
      edges.push({ id: edgeId, from, to, label: sourceEdge.label || "" });
    });

    const routeSelections: Record<string, string> = {};
    Object.entries(input.routeSelections).forEach(([sourceNodeId, sourceEdgeId]) => {
      const source = chainBySource.get(sourceNodeId)?.last;
      const edge = edgeIdMap.get(sourceEdgeId);
      if (source && edge) routeSelections[source] = edge;
    });

    const branchCanvas: BranchCanvas = {
      id: canvasId,
      name: uniqueCanvasName(project),
      type: "branch",
      acts: structuredClone(input.acts),
      nodes,
      edges,
      actBreaks: [],
      routeSelections,
      createdAt: now,
      updatedAt: now,
      aiOptimization: metadata
    };
    compactBranchLayout(branchCanvas);
    normalizeBranchActBreaks(branchCanvas, true);
    canvas = branchCanvas;
  }

  ensureCapacities(canvas);
  project.canvases.push(canvas);
  project.activeCanvasId = canvas.id;
  project.updatedAt = now;
  document.activeProjectId = project.id;

  const validation = validateWorkspaceDocument(document);
  if (!validation.valid) {
    throw new Error(validation.issues.slice(0, 3).map((issue) => issue.message).join("；"));
  }
  return document;
}
