import type { BranchCanvas } from "./types";

export function deriveBranchActBreaks(canvas: BranchCanvas): number[] {
  const actCount = canvas.acts.length;
  if (actCount <= 1) return [];
  const maxStep = Math.max(-1, ...canvas.nodes.map((node) => node.step));
  let previous = 0;

  return Array.from({ length: actCount - 1 }, (_, breakIndex) => {
    const nextAct = breakIndex + 1;
    const firstStep = Math.min(
      ...canvas.nodes.filter((node) => node.act >= nextAct).map((node) => node.step)
    );
    const fallback = Math.min(maxStep + 1, previous + 1);
    const boundary = Number.isFinite(firstStep) ? firstStep : fallback;
    previous = Math.max(previous, boundary);
    return previous;
  });
}

export function assignBranchActsFromBreaks(canvas: BranchCanvas): void {
  const lastAct = Math.max(0, canvas.acts.length - 1);
  canvas.nodes.forEach((node) => {
    node.act = Math.min(
      lastAct,
      canvas.actBreaks.reduce((act, boundary) => act + Number(node.step >= boundary), 0)
    );
  });
}

export function normalizeBranchActBreaks(
  canvas: BranchCanvas,
  preserveAssignments = false
): void {
  if (canvas.acts.length <= 1) {
    canvas.actBreaks = [];
    canvas.nodes.forEach((node) => {
      node.act = 0;
    });
    return;
  }

  if (preserveAssignments || !Array.isArray(canvas.actBreaks)) {
    canvas.actBreaks = deriveBranchActBreaks(canvas);
  } else {
    const maxStep = Math.max(-1, ...canvas.nodes.map((node) => node.step));
    const source = [...canvas.actBreaks];
    let previous = 0;
    canvas.actBreaks = Array.from({ length: canvas.acts.length - 1 }, (_, index) => {
      const raw = Number.isInteger(source[index]) ? source[index] : previous + 1;
      previous = Math.max(previous, Math.min(maxStep + 1, raw));
      return previous;
    });
  }
  assignBranchActsFromBreaks(canvas);
}

export function compactBranchLayout(canvas: BranchCanvas): void {
  const nodesById = new Map(canvas.nodes.map((node) => [node.id, node]));
  const originalOrder = new Map(
    [...canvas.nodes]
      .sort((a, b) => a.step - b.step || a.lane - b.lane || a.id.localeCompare(b.id))
      .map((node, index) => [node.id, index])
  );
  const incoming = new Map(canvas.nodes.map((node) => [node.id, [] as string[]]));
  const outgoing = new Map(canvas.nodes.map((node) => [node.id, [] as string[]]));
  const indegree = new Map(canvas.nodes.map((node) => [node.id, 0]));

  canvas.edges.forEach((edge) => {
    if (!nodesById.has(edge.from) || !nodesById.has(edge.to)) return;
    outgoing.get(edge.from)?.push(edge.to);
    incoming.get(edge.to)?.push(edge.from);
    indegree.set(edge.to, (indegree.get(edge.to) || 0) + 1);
  });

  const queue = canvas.nodes.filter((node) => indegree.get(node.id) === 0);
  const assignedSteps = new Map<string, number>();
  const nextStepByLane = new Map<number, number>();
  const processed: string[] = [];

  while (queue.length) {
    queue.sort(
      (a, b) =>
        (originalOrder.get(a.id) || 0) - (originalOrder.get(b.id) || 0) ||
        a.id.localeCompare(b.id)
    );
    const node = queue.shift();
    if (!node) break;
    const predecessorStep = Math.max(
      -1,
      ...(incoming.get(node.id) || []).map((nodeId) => assignedSteps.get(nodeId) ?? -1)
    );
    const step = Math.max(predecessorStep + 1, nextStepByLane.get(node.lane) || 0);
    assignedSteps.set(node.id, step);
    nextStepByLane.set(node.lane, step + 1);
    processed.push(node.id);

    (outgoing.get(node.id) || []).forEach((targetId) => {
      const nextIndegree = (indegree.get(targetId) || 0) - 1;
      indegree.set(targetId, nextIndegree);
      if (nextIndegree === 0) {
        const target = nodesById.get(targetId);
        if (target) queue.push(target);
      }
    });
  }

  if (processed.length !== canvas.nodes.length) return;
  canvas.nodes.forEach((node) => {
    node.step = assignedSteps.get(node.id) || 0;
  });
}
