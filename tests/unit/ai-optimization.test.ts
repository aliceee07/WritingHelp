import { describe, expect, test } from "vitest";
import {
  applyAiOptimization,
  createAiOptimizationInput,
  validateAiOptimizationResult
} from "../../src/ai/optimization";
import type { AiOptimizationResult } from "../../src/ai/types";
import type { BranchCanvas, WorkspaceDocument } from "../../src/domain/types";

function fixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "Branch Story",
        logline: "A choice rejoins before the ending.",
        storyBlocks: ["a", "b", "c", "d"].map((id) => ({
          id: `block-${id}`,
          title: `Block ${id.toUpperCase()}`,
          summary: `Summary ${id}`,
          characters: ["character-1"],
          emotion: 0,
          theory: "未标记",
          notes: ""
        })),
        canvases: [
          {
            id: "branch-1",
            name: "Source Branch",
            type: "branch",
            acts: [
              { title: "One", subtitle: "", description: "", color: "#111111", capacity: 4 },
              { title: "Two", subtitle: "", description: "", color: "#222222", capacity: 4 }
            ],
            nodes: [
              { id: "node-a", blockId: "block-a", kind: "choice", lane: 0, step: 0, act: 0 },
              { id: "node-b", blockId: "block-b", kind: "story", lane: 0, step: 1, act: 0 },
              { id: "node-c", blockId: "block-c", kind: "story", lane: 1, step: 1, act: 0 },
              { id: "node-d", blockId: "block-d", kind: "merge", lane: 0, step: 2, act: 1 }
            ],
            edges: [
              { id: "edge-ab", from: "node-a", to: "node-b", label: "Left" },
              { id: "edge-ac", from: "node-a", to: "node-c", label: "Right" },
              { id: "edge-bd", from: "node-b", to: "node-d", label: "" },
              { id: "edge-cd", from: "node-c", to: "node-d", label: "" }
            ],
            actBreaks: [2],
            routeSelections: { "node-a": "edge-ac" },
            createdAt: "2026-06-12T00:00:00.000Z",
            updatedAt: "2026-06-12T00:00:00.000Z"
          }
        ],
        activeCanvasId: "branch-1",
        characters: [
          {
            id: "character-1",
            name: "Hero",
            short: "H",
            color: "#123456",
            role: "Lead",
            goal: "Choose",
            conflict: "",
            arc: ""
          }
        ],
        notes: [],
        createdAt: "2026-06-12T00:00:00.000Z",
        updatedAt: "2026-06-12T00:00:00.000Z"
      }
    ],
    activeGameProjectId: null,
    gameProjects: []
  };
}

function resultFor(input: ReturnType<typeof createAiOptimizationInput>): AiOptimizationResult {
  return {
    version: 1,
    characters: [
      {
        key: "hero",
        name: "Hero",
        role: "Lead",
        goal: "Choose",
        conflict: "",
        arc: "",
        sourceCharacterId: "character-1"
      }
    ],
    items: input.items.map((item) => ({
      sourceItemId: item.id,
      beats:
        item.id === "node-a"
          ? [
              {
                key: "a-setup",
                title: "Choice Setup",
                summary: "The choice is presented.",
                characterKeys: ["hero"],
                emotion: -1,
                emotionLabel: "Pressure",
                theory: "Choice setup",
                notes: "",
                actIndex: 0
              },
              {
                key: "a-decision",
                title: "Decision",
                summary: "The hero chooses.",
                characterKeys: ["hero"],
                emotion: -2,
                emotionLabel: "Decision",
                theory: "Choice",
                notes: "",
                actIndex: 0
              }
            ]
          : [
              {
                key: `${item.id}-beat`,
                title: item.title,
                summary: item.summary,
                characterKeys: ["hero"],
                emotion: 0,
                emotionLabel: "",
                theory: "未标记",
                notes: "",
                actIndex: item.actIndex
              }
            ]
    }))
  };
}

describe("AI optimization", () => {
  test("expands branch nodes without changing choices or merges", () => {
    const source = fixture();
    const project = source.projects[0];
    const branch = project.canvases[0] as BranchCanvas;
    const input = createAiOptimizationInput(project, branch, "branch-full");
    const result = applyAiOptimization(source, input, resultFor(input), "test-model");

    expect(source.projects[0].storyBlocks).toHaveLength(4);
    expect(source.projects[0].canvases).toHaveLength(1);

    const nextProject = result.projects[0];
    expect(nextProject.storyBlocks).toHaveLength(9);
    expect(nextProject.characters).toHaveLength(2);
    expect(nextProject.characters[1].name).toBe("Hero（AI优化）");

    const optimized = nextProject.canvases[1];
    expect(optimized.type).toBe("branch");
    if (optimized.type !== "branch") throw new Error("optimized canvas is not branch");
    expect(optimized.nodes).toHaveLength(5);
    expect(optimized.edges).toHaveLength(5);

    const choiceNode = optimized.nodes.find((node) => node.kind === "choice");
    const mergeNode = optimized.nodes.find((node) => node.kind === "merge");
    expect(choiceNode).toBeTruthy();
    expect(mergeNode).toBeTruthy();
    expect(optimized.edges.filter((edge) => edge.from === choiceNode?.id).map((edge) => edge.label))
      .toEqual(["Left", "Right"]);
    expect(optimized.edges.filter((edge) => edge.to === mergeNode?.id)).toHaveLength(2);
    expect(optimized.routeSelections[choiceNode?.id || ""]).toBeTruthy();
  });

  test("turns the selected branch path into a linear AI canvas", () => {
    const source = fixture();
    const project = source.projects[0];
    const input = createAiOptimizationInput(
      project,
      project.canvases[0] as BranchCanvas,
      "branch-path"
    );
    expect(input.items.map((item) => item.id)).toEqual(["node-a", "node-c", "node-d"]);
    expect(input.outputCanvasType).toBe("linear");

    const result = applyAiOptimization(source, input, resultFor(input), "test-model");
    const optimized = result.projects[0].canvases[1];
    expect(optimized.type).toBe("linear");
    if (optimized.type !== "linear") throw new Error("optimized canvas is not linear");
    expect(optimized.placements).toHaveLength(4);
  });

  test("rejects missing source items before writing", () => {
    const source = fixture();
    const project = source.projects[0];
    const input = createAiOptimizationInput(
      project,
      project.canvases[0] as BranchCanvas,
      "branch-full"
    );
    const invalid = resultFor(input);
    invalid.items.pop();
    expect(() => validateAiOptimizationResult(invalid, input)).toThrow("缺少来源项");
  });
});
