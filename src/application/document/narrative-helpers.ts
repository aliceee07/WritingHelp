import type {
  BranchCanvas,
  BranchEdge,
  BranchNode,
  LinearPlacement,
  NarrativeCanvas,
  Project,
  StoryBlock
} from "../../domain/types";

import { EMOTION_MAX, EMOTION_MIN } from "../../domain/field-validation";

export { EMOTION_MAX, EMOTION_MIN } from "../../domain/field-validation";

export function clampEmotion(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(EMOTION_MIN, Math.min(EMOTION_MAX, Math.round(value)));
}

export function storyBlockById(project: Project, blockId: string): StoryBlock | undefined {
  return project.storyBlocks.find((block) => block.id === blockId);
}

export function resolveCharacterNames(project: Project, characterIds: string[]): string[] {
  return characterIds
    .map(
      (characterId) => project.characters.find((character) => character.id === characterId)?.name
    )
    .filter((name): name is string => Boolean(name));
}

export function formatJoinedNames(names: string[], fallback = "无"): string {
  return names.length ? names.join("、") : fallback;
}

export function sortedLinearPlacements(placements: LinearPlacement[]): LinearPlacement[] {
  return [...placements].sort((a, b) => a.order - b.order);
}

export function orderedLinearBlockIds(placements: LinearPlacement[]): string[] {
  return sortedLinearPlacements(placements).map((placement) => placement.blockId);
}

export function orderedCanvasBlockIds(canvas: NarrativeCanvas): string[] {
  if (canvas.type === "linear") {
    return orderedLinearBlockIds(canvas.placements);
  }
  return [...canvas.nodes]
    .sort((left, right) => left.step - right.step || left.lane - right.lane)
    .map((node) => node.blockId);
}

const ACT_LABELS = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕", "第八幕"];

export function actLabel(index: number): string {
  return ACT_LABELS[index] || `第 ${index + 1} 幕`;
}

export interface ManuscriptEntry {
  block: StoryBlock;
  act: number;
  incomingLabel?: string;
}

export function sortedOutgoingBranchEdges(canvas: BranchCanvas, sourceId: string): BranchEdge[] {
  return canvas.edges
    .filter((edge) => edge.from === sourceId)
    .sort((a, b) => {
      const nodeA = canvas.nodes.find((node) => node.id === a.to);
      const nodeB = canvas.nodes.find((node) => node.id === b.to);
      return (nodeA?.lane || 0) - (nodeB?.lane || 0) || (nodeA?.step || 0) - (nodeB?.step || 0);
    });
}

export function branchPathManuscriptEntries(project: Project, canvas: BranchCanvas): ManuscriptEntry[] {
  if (!canvas.nodes.length) return [];
  const incomingNodeIds = new Set(canvas.edges.map((edge) => edge.to));
  let current: BranchNode | undefined =
    [...canvas.nodes]
      .filter((node) => !incomingNodeIds.has(node.id))
      .sort((a, b) => a.step - b.step || a.lane - b.lane)[0] || canvas.nodes[0];
  const entries: ManuscriptEntry[] = [];
  const visited = new Set<string>();
  let incomingLabel = "";

  while (current && !visited.has(current.id)) {
    const currentId: string = current.id;
    visited.add(currentId);
    const block = storyBlockById(project, current.blockId);
    if (block) entries.push({ block, act: current.act, incomingLabel });
    const outgoing = sortedOutgoingBranchEdges(canvas, currentId);
    if (!outgoing.length) break;
    const selectedEdge: BranchEdge =
      outgoing.find((edge) => edge.id === canvas.routeSelections[currentId]) || outgoing[0];
    incomingLabel = selectedEdge.label;
    current = canvas.nodes.find((node) => node.id === selectedEdge.to);
  }

  return entries;
}

export function canvasManuscriptEntries(project: Project, canvas: NarrativeCanvas): ManuscriptEntry[] {
  if (canvas.type === "branch") return branchPathManuscriptEntries(project, canvas);
  return sortedLinearPlacements(canvas.placements).flatMap((placement) => {
    const block = storyBlockById(project, placement.blockId);
    return block ? [{ block, act: placement.act }] : [];
  });
}
