import { validateWorkspaceDocument } from "../../domain/invariants";
import {
  assignBranchActsFromBreaks,
  compactBranchLayout,
  normalizeBranchActBreaks
} from "../../domain/branch-layout";
import { requireDocumentTarget } from "../document/framework";
import {
  assertDocumentTargetKind,
  buildDocumentApplyContext,
  type ApplyDocumentCommand,
  validateApplyDocumentCommand
} from "../document/document-target-map";
import "../document/targets";
import { linearCanvasTarget } from "../document/targets/linear-canvas";
import { cascadeRemoveCharacterReferences } from "../entity-reference-cleanup";
import type { ParsedCanvasDocument } from "../canvas-document";
import type {
  ActDefinition,
  BranchCanvas,
  NarrativeCanvas,
  WorkspaceDocument
} from "../../domain/types";

export type WorkspaceCommand =
  | { type: "delete-project"; projectId: string }
  | { type: "delete-game-project"; projectId: string }
  | { type: "delete-canvas"; projectId: string; canvasId: string }
  | { type: "delete-story-block"; projectId: string; blockId: string }
  | { type: "delete-story-blocks"; projectId: string; blockIds: string[] }
  | { type: "remove-story-block-reference"; projectId: string; canvasId: string; blockId: string }
  | {
      type: "update-act";
      projectId: string;
      canvasId: string;
      actIndex: number;
      act: ActDefinition;
    }
  | {
      type: "insert-act";
      projectId: string;
      canvasId: string;
      actIndex: number;
      act: ActDefinition;
    }
  | { type: "delete-act"; projectId: string; canvasId: string; actIndex: number }
  | {
      type: "replace-acts";
      projectId: string;
      canvasId: string;
      acts: ActDefinition[];
    }
  | {
      type: "set-branch-successor";
      projectId: string;
      canvasId: string;
      nodeId: string;
      successorNodeId: string | null;
      edgeLabel?: string;
    }
  | {
      type: "set-branch-act-break";
      projectId: string;
      canvasId: string;
      actIndex: number;
      step: number;
    }
  | {
      type: "move-branch-node";
      projectId: string;
      canvasId: string;
      nodeId: string;
      targetStep: number;
    }
  | { type: "normalize-branch-layout"; projectId: string; canvasId: string }
  | { type: "delete-character"; projectId: string; characterId: string }
  | { type: "delete-characters"; projectId: string; characterIds: string[] }
  | ApplyDocumentCommand
  /**
   * @deprecated Use `apply-document` with `target: "linear-canvas"`.
   * Planned removal after Vault phase C when document commands fully replace legacy callers.
   */
  | {
      type: "apply-linear-document";
      projectId: string;
      canvasId: string;
      projectKind?: "story" | "game";
      doc: ParsedCanvasDocument;
    };

function projectById(document: WorkspaceDocument, projectId: string) {
  const project = document.projects.find((candidate) => candidate.id === projectId);
  if (!project) throw new Error(`作品 ${projectId} 不存在`);
  return project;
}

function gameProjectById(document: WorkspaceDocument, projectId: string) {
  const project = document.gameProjects.find((candidate) => candidate.id === projectId);
  if (!project) throw new Error(`游戏项目 ${projectId} 不存在`);
  return project;
}

function projectByKind(
  document: WorkspaceDocument,
  projectId: string,
  projectKind: "story" | "game" | undefined
) {
  return projectKind === "game"
    ? gameProjectById(document, projectId)
    : projectById(document, projectId);
}

function canvasById(
  document: WorkspaceDocument,
  projectId: string,
  canvasId: string
): NarrativeCanvas {
  const project = projectById(document, projectId);
  const canvas = project.canvases.find((candidate) => candidate.id === canvasId);
  if (!canvas) throw new Error(`画布 ${canvasId} 不存在`);
  return canvas;
}

function actAssignments(canvas: NarrativeCanvas): Array<{ act: number }> {
  return canvas.type === "linear" ? canvas.placements : canvas.nodes;
}

function ensureActCapacities(canvas: NarrativeCanvas) {
  const counts = Array.from({ length: canvas.acts.length }, () => 0);
  actAssignments(canvas).forEach((item) => {
    if (Number.isInteger(item.act) && item.act >= 0 && item.act < counts.length) {
      counts[item.act] += 1;
    }
  });
  canvas.acts.forEach((act, index) => {
    act.capacity = Math.max(1, Number(act.capacity) || 1, counts[index]);
  });
}

function removeBranchBlockReference(canvas: BranchCanvas, blockId: string) {
  const removedNodeIds = new Set(
    canvas.nodes.filter((node) => node.blockId === blockId).map((node) => node.id)
  );
  canvas.nodes = canvas.nodes.filter((node) => !removedNodeIds.has(node.id));
  canvas.edges = canvas.edges.filter(
    (edge) => !removedNodeIds.has(edge.from) && !removedNodeIds.has(edge.to)
  );
  const edgeIds = new Set(canvas.edges.map((edge) => edge.id));
  canvas.routeSelections = Object.fromEntries(
    Object.entries(canvas.routeSelections).filter(
      ([sourceId, edgeId]) => !removedNodeIds.has(sourceId) && edgeIds.has(edgeId)
    )
  );
  compactBranchLayout(canvas);
  normalizeBranchActBreaks(canvas, true);
}

function removeBlockFromCanvas(canvas: WorkspaceDocument["projects"][number]["canvases"][number], blockId: string) {
  if (canvas.type === "linear") {
    canvas.placements = canvas.placements
      .filter((placement) => placement.blockId !== blockId)
      .map((placement, order) => ({ ...placement, order }));
  } else {
    removeBranchBlockReference(canvas, blockId);
  }
  canvas.updatedAt = new Date().toISOString();
}

function removeBlocksFromCanvas(
  canvas: WorkspaceDocument["projects"][number]["canvases"][number],
  blockIds: Set<string>
) {
  if (canvas.type === "linear") {
    canvas.placements = canvas.placements
      .filter((placement) => !blockIds.has(placement.blockId))
      .map((placement, order) => ({ ...placement, order }));
  } else {
    const removedNodeIds = new Set(
      canvas.nodes.filter((node) => blockIds.has(node.blockId)).map((node) => node.id)
    );
    canvas.nodes = canvas.nodes.filter((node) => !removedNodeIds.has(node.id));
    canvas.edges = canvas.edges.filter(
      (edge) => !removedNodeIds.has(edge.from) && !removedNodeIds.has(edge.to)
    );
    const edgeIds = new Set(canvas.edges.map((edge) => edge.id));
    canvas.routeSelections = Object.fromEntries(
      Object.entries(canvas.routeSelections).filter(
        ([sourceId, edgeId]) => !removedNodeIds.has(sourceId) && edgeIds.has(edgeId)
      )
    );
    compactBranchLayout(canvas);
    normalizeBranchActBreaks(canvas, true);
  }
  canvas.updatedAt = new Date().toISOString();
}

function branchCanvasById(
  document: WorkspaceDocument,
  projectId: string,
  canvasId: string
): BranchCanvas {
  const project = projectById(document, projectId);
  const canvas = project.canvases.find((candidate) => candidate.id === canvasId);
  if (!canvas) throw new Error(`画布 ${canvasId} 不存在`);
  if (canvas.type !== "branch") throw new Error("只有分支画布可以修改后续节点");
  return canvas;
}

function branchHasPath(canvas: BranchCanvas, sourceId: string, targetId: string): boolean {
  const visited = new Set<string>();
  const queue = [sourceId];
  while (queue.length) {
    const current = queue.shift();
    if (!current || visited.has(current)) continue;
    if (current === targetId) return true;
    visited.add(current);
    canvas.edges
      .filter((edge) => edge.from === current)
      .forEach((edge) => queue.push(edge.to));
  }
  return false;
}

export function executeWorkspaceCommand(
  source: WorkspaceDocument,
  command: WorkspaceCommand
): WorkspaceDocument {
  const document = structuredClone(source);
  const now = new Date().toISOString();

  if (command.type === "delete-project") {
    const index = document.projects.findIndex((project) => project.id === command.projectId);
    if (index < 0) throw new Error(`作品 ${command.projectId} 不存在`);
    document.projects.splice(index, 1);
    if (document.activeProjectId === command.projectId) {
      document.activeProjectId =
        document.projects[index]?.id || document.projects[index - 1]?.id || null;
    }
  }

  if (command.type === "delete-game-project") {
    document.gameProjects = Array.isArray(document.gameProjects) ? document.gameProjects : [];
    const index = document.gameProjects.findIndex((project) => project.id === command.projectId);
    if (index < 0) throw new Error(`游戏文案 ${command.projectId} 不存在`);
    document.gameProjects.splice(index, 1);
    if (document.activeGameProjectId === command.projectId) {
      document.activeGameProjectId =
        document.gameProjects[index]?.id || document.gameProjects[index - 1]?.id || null;
    }
  }

  if (command.type === "delete-canvas") {
    const project = projectById(document, command.projectId);
    const index = project.canvases.findIndex((canvas) => canvas.id === command.canvasId);
    if (index < 0) throw new Error(`画布 ${command.canvasId} 不存在`);
    project.canvases.splice(index, 1);
    if (project.activeCanvasId === command.canvasId) {
      project.activeCanvasId =
        project.canvases[index]?.id || project.canvases[index - 1]?.id || null;
    }
    project.updatedAt = now;
  }

  if (command.type === "remove-story-block-reference") {
    const project = projectById(document, command.projectId);
    const canvas = project.canvases.find((candidate) => candidate.id === command.canvasId);
    if (!canvas) throw new Error(`画布 ${command.canvasId} 不存在`);
    removeBlockFromCanvas(canvas, command.blockId);
    project.updatedAt = now;
  }

  if (command.type === "delete-story-block") {
    const project = projectById(document, command.projectId);
    if (!project.storyBlocks.some((block) => block.id === command.blockId)) {
      throw new Error(`剧情块 ${command.blockId} 不存在`);
    }
    project.canvases.forEach((canvas) => removeBlockFromCanvas(canvas, command.blockId));
    project.storyBlocks = project.storyBlocks.filter((block) => block.id !== command.blockId);
    project.updatedAt = now;
  }

  if (command.type === "delete-story-blocks") {
    const project = projectById(document, command.projectId);
    const blockIds = new Set(command.blockIds);
    const existingIds = new Set(project.storyBlocks.map((block) => block.id));
    const missingIds = [...blockIds].filter((blockId) => !existingIds.has(blockId));
    if (!blockIds.size) throw new Error("请至少选择一个剧情块");
    if (missingIds.length) throw new Error(`剧情块 ${missingIds.join("、")} 不存在`);
    project.canvases.forEach((canvas) => removeBlocksFromCanvas(canvas, blockIds));
    project.storyBlocks = project.storyBlocks.filter((block) => !blockIds.has(block.id));
    project.updatedAt = now;
  }

  if (command.type === "update-act") {
    const project = projectById(document, command.projectId);
    const canvas = canvasById(document, command.projectId, command.canvasId);
    if (!canvas.acts[command.actIndex]) throw new Error("要编辑的幕不存在");
    canvas.acts[command.actIndex] = { ...command.act };
    ensureActCapacities(canvas);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "insert-act") {
    const project = projectById(document, command.projectId);
    const canvas = canvasById(document, command.projectId, command.canvasId);
    if (
      !Number.isInteger(command.actIndex) ||
      command.actIndex < 0 ||
      command.actIndex > canvas.acts.length
    ) {
      throw new Error("新增幕的位置无效");
    }
    canvas.acts.splice(command.actIndex, 0, { ...command.act });
    actAssignments(canvas).forEach((item) => {
      if (item.act >= command.actIndex) item.act += 1;
    });
    if (canvas.type === "branch") normalizeBranchActBreaks(canvas, true);
    ensureActCapacities(canvas);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "delete-act") {
    const project = projectById(document, command.projectId);
    const canvas = canvasById(document, command.projectId, command.canvasId);
    if (canvas.acts.length <= 1) throw new Error("画布至少需要保留一幕");
    if (!canvas.acts[command.actIndex]) throw new Error("要删除的幕不存在");
    const targetAct = command.actIndex > 0 ? command.actIndex - 1 : 0;
    canvas.acts.splice(command.actIndex, 1);
    actAssignments(canvas).forEach((item) => {
      if (item.act === command.actIndex) item.act = targetAct;
      else if (item.act > command.actIndex) item.act -= 1;
    });
    if (canvas.type === "branch") normalizeBranchActBreaks(canvas, true);
    ensureActCapacities(canvas);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "replace-acts") {
    const project = projectById(document, command.projectId);
    const canvas = canvasById(document, command.projectId, command.canvasId);
    if (!command.acts.length) throw new Error("画布至少需要保留一幕");
    canvas.acts = command.acts.map((act) => ({ ...act }));
    const lastAct = canvas.acts.length - 1;
    actAssignments(canvas).forEach((item) => {
      item.act = Math.max(0, Math.min(lastAct, item.act));
    });
    if (canvas.type === "branch") normalizeBranchActBreaks(canvas, true);
    ensureActCapacities(canvas);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "set-branch-successor") {
    const project = projectById(document, command.projectId);
    const canvas = branchCanvasById(document, command.projectId, command.canvasId);
    const node = canvas.nodes.find((candidate) => candidate.id === command.nodeId);
    if (!node) throw new Error(`节点 ${command.nodeId} 不存在`);
    const outgoing = canvas.edges.filter((edge) => edge.from === node.id);
    if (outgoing.length > 1) {
      throw new Error("该节点已有多条分支线路，请在线路选择中管理");
    }

    const existingEdge = outgoing[0] || null;
    if (command.successorNodeId === null) {
      if (existingEdge) canvas.edges = canvas.edges.filter((edge) => edge.id !== existingEdge.id);
      delete canvas.routeSelections[node.id];
    } else {
      const successor = canvas.nodes.find(
        (candidate) => candidate.id === command.successorNodeId
      );
      if (!successor) throw new Error(`后续节点 ${command.successorNodeId} 不存在`);
      if (successor.id === node.id) throw new Error("节点不能连接到自身");
      if (successor.step <= node.step) throw new Error("只能连接到当前节点之后的已有节点");
      const edgesWithoutCurrent = existingEdge
        ? canvas.edges.filter((edge) => edge.id !== existingEdge.id)
        : canvas.edges;
      const candidateCanvas = { ...canvas, edges: edgesWithoutCurrent };
      if (branchHasPath(candidateCanvas, successor.id, node.id)) {
        throw new Error("该连接会形成环路");
      }

      const edge = existingEdge
        ? { ...existingEdge, to: successor.id, label: command.edgeLabel?.trim() || "" }
        : {
            id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            from: node.id,
            to: successor.id,
            label: command.edgeLabel?.trim() || ""
          };
      canvas.edges = [...edgesWithoutCurrent, edge];
      canvas.routeSelections[node.id] = edge.id;
    }
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "set-branch-act-break") {
    const project = projectById(document, command.projectId);
    const canvas = branchCanvasById(document, command.projectId, command.canvasId);
    normalizeBranchActBreaks(canvas);
    if (
      !Number.isInteger(command.actIndex) ||
      command.actIndex <= 0 ||
      command.actIndex >= canvas.acts.length
    ) {
      throw new Error("幕分割线不存在");
    }
    const breakIndex = command.actIndex - 1;
    const maxStep = Math.max(0, ...canvas.nodes.map((node) => node.step));
    const canKeepEveryActVisible = maxStep + 1 >= canvas.acts.length;
    const previous = breakIndex > 0 ? canvas.actBreaks[breakIndex - 1] : 0;
    const next =
      breakIndex < canvas.actBreaks.length - 1
        ? canvas.actBreaks[breakIndex + 1]
        : maxStep + 1;
    const minimum = canKeepEveryActVisible ? previous + 1 : previous;
    const maximum = canKeepEveryActVisible ? next - 1 : next;
    canvas.actBreaks[breakIndex] = Math.max(
      minimum,
      Math.min(maximum, Math.max(0, Math.min(maxStep + 1, Math.round(command.step))))
    );
    assignBranchActsFromBreaks(canvas);
    ensureActCapacities(canvas);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "move-branch-node") {
    const project = projectById(document, command.projectId);
    const canvas = branchCanvasById(document, command.projectId, command.canvasId);
    normalizeBranchActBreaks(canvas);
    const node = canvas.nodes.find((candidate) => candidate.id === command.nodeId);
    if (!node) throw new Error(`节点 ${command.nodeId} 不存在`);

    const oldStep = node.step;
    const oldColumnHasOtherNodes = canvas.nodes.some(
      (candidate) => candidate.id !== node.id && candidate.step === oldStep
    );
    let targetStep = Math.max(
      0,
      Math.min(
        Math.max(0, ...canvas.nodes.map((candidate) => candidate.step)) + 1,
        Math.round(command.targetStep)
      )
    );

    if (!oldColumnHasOtherNodes) {
      canvas.nodes.forEach((candidate) => {
        if (candidate.id !== node.id && candidate.step > oldStep) candidate.step -= 1;
      });
      if (targetStep > oldStep) targetStep -= 1;
    }

    canvas.nodes.forEach((candidate) => {
      if (candidate.id !== node.id && candidate.step >= targetStep) candidate.step += 1;
    });
    node.step = targetStep;

    const nodesById = new Map(canvas.nodes.map((candidate) => [candidate.id, candidate]));
    const invalidEdge = canvas.edges.find((edge) => {
      const from = nodesById.get(edge.from);
      const to = nodesById.get(edge.to);
      return from && to && from.step >= to.step;
    });
    if (invalidEdge) {
      throw new Error("节点不能移动到前置剧情之前或后续剧情之后");
    }

    assignBranchActsFromBreaks(canvas);
    ensureActCapacities(canvas);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "normalize-branch-layout") {
    const project = projectById(document, command.projectId);
    const canvas = branchCanvasById(document, command.projectId, command.canvasId);
    compactBranchLayout(canvas);
    normalizeBranchActBreaks(canvas, true);
    canvas.updatedAt = now;
    project.updatedAt = now;
  }

  if (command.type === "delete-character") {
    const project = projectById(document, command.projectId);
    if (!project.characters.some((character) => character.id === command.characterId)) {
      throw new Error(`角色 ${command.characterId} 不存在`);
    }
    project.characters = project.characters.filter(
      (character) => character.id !== command.characterId
    );
    cascadeRemoveCharacterReferences(project, [command.characterId]);
    project.updatedAt = now;
  }

  if (command.type === "delete-characters") {
    const project = projectById(document, command.projectId);
    const characterIds = new Set(command.characterIds);
    const existingIds = new Set(project.characters.map((character) => character.id));
    const missingIds = [...characterIds].filter((characterId) => !existingIds.has(characterId));
    if (!characterIds.size) throw new Error("请至少选择一个角色");
    if (missingIds.length) throw new Error(`角色 ${missingIds.join("、")} 不存在`);
    project.characters = project.characters.filter(
      (character) => !characterIds.has(character.id)
    );
    cascadeRemoveCharacterReferences(project, characterIds);
    project.updatedAt = now;
  }

  if (command.type === "apply-document") {
    if (!validateApplyDocumentCommand(command)) {
      throw new Error("文档目标、上下文或解析结果类型不匹配");
    }
    const targetKind = assertDocumentTargetKind(command.target);
    const target = requireDocumentTarget(targetKind);
    const context = buildDocumentApplyContext(command);
    if (targetKind === "characters") {
      const project = projectByKind(
        document,
        command.projectId || "",
        command.projectKind
      );
      const beforeIds = new Set(project.characters.map((character) => character.id));
      target.apply(document, context, command.doc);
      const afterIds = new Set(project.characters.map((character) => character.id));
      const removedCharacterIds = [...beforeIds].filter((id) => !afterIds.has(id));
      if (removedCharacterIds.length) {
        cascadeRemoveCharacterReferences(project, removedCharacterIds);
        project.updatedAt = now;
      }
    } else {
      target.apply(document, context, command.doc);
    }
  }

  if (command.type === "apply-linear-document") {
    linearCanvasTarget.apply(
      document,
      {
        projectId: command.projectId,
        canvasId: command.canvasId,
        projectKind: command.projectKind ?? "story"
      },
      command.doc
    );
  }

  const validation = validateWorkspaceDocument(document);
  if (!validation.valid) {
    throw new Error(validation.issues.map((issue) => issue.message).join("；"));
  }
  return document;
}
