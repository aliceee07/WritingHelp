import { describe, expect, test } from "vitest";
import { validateWorkspaceDocument } from "../../src/domain/invariants";
import type { WorkspaceDocument } from "../../src/domain/types";

function workspace(): WorkspaceDocument {
  return {
    schemaVersion: 7,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "Test",
        logline: "",
        storyBlocks: [
          {
            id: "block-1",
            title: "Block",
            summary: "",
            characters: ["character-1"],
            emotion: 0,
            theory: "未标记",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "canvas-1",
            name: "Linear",
            type: "linear",
            acts: [
              {
                title: "Act",
                subtitle: "",
                description: "",
                color: "#000000",
                capacity: 4
              }
            ],
            placements: [{ id: "placement-1", blockId: "block-1", act: 0, order: 0 }],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "canvas-1",
        characters: [
          {
            id: "character-1",
            name: "Character",
            short: "C",
            color: "#000000",
            role: "",
            goal: "",
            conflict: "",
            arc: ""
          }
        ],
        notes: [],
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ]
  };
}

describe("validateWorkspaceDocument", () => {
  test("accepts a consistent workspace", () => {
    expect(validateWorkspaceDocument(workspace())).toEqual({ valid: true, issues: [] });
  });

  test("rejects duplicate and orphan references", () => {
    const document = workspace();
    const project = document.projects[0];
    project.storyBlocks.push({ ...project.storyBlocks[0] });
    project.canvases[0].type === "linear" &&
      project.canvases[0].placements.push({
        id: "placement-2",
        blockId: "missing-block",
        act: 2,
        order: 4
      });

    const codes = validateWorkspaceDocument(document).issues.map((issue) => issue.code);
    expect(codes).toContain("duplicate-id");
    expect(codes).toContain("orphan-block-reference");
    expect(codes).toContain("invalid-act");
    expect(codes).toContain("invalid-order");
  });

  test("rejects branch cycles and invalid route selections", () => {
    const document = workspace();
    const project = document.projects[0];
    project.storyBlocks.push({
      ...project.storyBlocks[0],
      id: "block-2",
      characters: []
    });
    project.canvases = [
      {
        id: "branch-1",
        name: "Branch",
        type: "branch",
        acts: project.canvases[0].acts,
        nodes: [
          { id: "node-1", blockId: "block-1", kind: "story", lane: 0, step: 0, act: 0 },
          { id: "node-2", blockId: "block-2", kind: "story", lane: 0, step: 1, act: 0 }
        ],
        edges: [
          { id: "edge-1", from: "node-1", to: "node-2", label: "" },
          { id: "edge-2", from: "node-2", to: "node-1", label: "" }
        ],
        actBreaks: [],
        routeSelections: { "node-1": "edge-2" },
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ];
    project.activeCanvasId = "branch-1";

    const codes = validateWorkspaceDocument(document).issues.map((issue) => issue.code);
    expect(codes).toContain("branch-cycle");
    expect(codes).toContain("invalid-route-selection");
  });
});
