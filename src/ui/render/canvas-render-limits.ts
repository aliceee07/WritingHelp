/** Maximum branch nodes rendered as interactive DOM cards in one pass. */
export const BRANCH_CANVAS_MAX_RENDERED_NODES = 120;

/** Maximum branch edges rendered as SVG paths in one pass. */
export const BRANCH_CANVAS_MAX_RENDERED_EDGES = 240;

/** Maximum path-summary buttons rendered for the current branch path. */
export const BRANCH_CANVAS_MAX_PATH_BUTTONS = 40;

export interface CanvasRenderBudget {
  nodeLimit: number;
  edgeLimit: number;
  pathButtonLimit: number;
  renderedNodeCount: number;
  renderedEdgeCount: number;
  totalNodeCount: number;
  totalEdgeCount: number;
  truncated: boolean;
}

export function branchCanvasRenderBudget(totalNodes: number, totalEdges = 0): CanvasRenderBudget {
  const nodeLimit = Math.min(BRANCH_CANVAS_MAX_RENDERED_NODES, totalNodes);
  const edgeLimit = Math.min(BRANCH_CANVAS_MAX_RENDERED_EDGES, totalEdges);
  return {
    nodeLimit,
    edgeLimit,
    pathButtonLimit: BRANCH_CANVAS_MAX_PATH_BUTTONS,
    renderedNodeCount: nodeLimit,
    renderedEdgeCount: edgeLimit,
    totalNodeCount: totalNodes,
    totalEdgeCount: totalEdges,
    truncated: totalNodes > BRANCH_CANVAS_MAX_RENDERED_NODES || totalEdges > BRANCH_CANVAS_MAX_RENDERED_EDGES
  };
}
