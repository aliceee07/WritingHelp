import { describe, expect, test } from "vitest";
import { executeWorkspaceCommand } from "../../src/application/commands/workspace";
import "../../src/application/document/targets";
import { validateWorkspaceDocument } from "../../src/domain/invariants";
import type { GameProject, WorkspaceDocument } from "../../src/domain/types";

function fixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "Project",
        logline: "",
        storyBlocks: [
          {
            id: "block-1",
            title: "Shared",
            summary: "",
            characters: ["character-1"],
            emotion: 0,
            theory: "未标记",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "linear-1",
            name: "Linear",
            type: "linear",
            acts: [
              { title: "Act", subtitle: "", description: "", color: "#000000", capacity: 4 }
            ],
            placements: [{ id: "placement-1", blockId: "block-1", act: 0, order: 0 }],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          },
          {
            id: "branch-1",
            name: "Branch",
            type: "branch",
            acts: [
              { title: "Act", subtitle: "", description: "", color: "#000000", capacity: 4 }
            ],
            nodes: [{ id: "node-1", blockId: "block-1", kind: "story", lane: 0, step: 0, act: 0 }],
            edges: [],
            actBreaks: [],
            routeSelections: {},
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "linear-1",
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
    ],
    activeGameProjectId: null,
    gameProjects: []
  };
}

function gameProject(id: string, name: string): GameProject {
  const mapId = `${id}-map`;
  return {
    id,
    name,
    logline: "",
    storyBlocks: [],
    canvases: [],
    activeCanvasId: null,
    characters: [],
    notes: [],
    game: {
      activeMapId: mapId,
      world: {
        overview: "",
        history: {
          summary: "",
          eras: []
        },
        maps: [
          {
            id: mapId,
            parentId: null,
            level: "world",
            name: "世界地图",
            description: "",
            points: []
          }
        ]
      }
    },
    createdAt: "2026-06-10T00:00:00.000Z",
    updatedAt: "2026-06-10T00:00:00.000Z"
  };
}

function branchChainFixture(): WorkspaceDocument {
  const document = fixture();
  const project = document.projects[0];
  const branch = project.canvases[1];
  if (branch.type !== "branch") throw new Error("fixture branch canvas missing");
  project.storyBlocks.push(
    {
      id: "block-2",
      title: "Second",
      summary: "",
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    },
    {
      id: "block-3",
      title: "Third",
      summary: "",
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    },
    {
      id: "block-4",
      title: "Fourth",
      summary: "",
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    }
  );
  branch.nodes = [
    { id: "node-1", blockId: "block-1", kind: "story", lane: 0, step: 0, act: 0 },
    { id: "node-2", blockId: "block-2", kind: "story", lane: 0, step: 1, act: 0 },
    { id: "node-3", blockId: "block-3", kind: "story", lane: 0, step: 2, act: 0 },
    { id: "node-4", blockId: "block-4", kind: "story", lane: 0, step: 3, act: 0 }
  ];
  branch.edges = [
    { id: "edge-1", from: "node-1", to: "node-2", label: "" },
    { id: "edge-2", from: "node-2", to: "node-3", label: "" },
    { id: "edge-3", from: "node-3", to: "node-4", label: "" }
  ];
  return document;
}

function multiActFixture(): WorkspaceDocument {
  const document = fixture();
  const project = document.projects[0];
  project.storyBlocks.push(
    {
      id: "block-2",
      title: "Second",
      summary: "",
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    },
    {
      id: "block-3",
      title: "Third",
      summary: "",
      characters: [],
      emotion: 0,
      theory: "未标记",
      notes: ""
    }
  );
  const acts = [
    { title: "One", subtitle: "", description: "", color: "#111111", capacity: 1 },
    { title: "Two", subtitle: "", description: "", color: "#222222", capacity: 1 },
    { title: "Three", subtitle: "", description: "", color: "#333333", capacity: 1 }
  ];
  const linear = project.canvases[0];
  if (linear.type !== "linear") throw new Error("fixture linear canvas missing");
  linear.acts = structuredClone(acts);
  linear.placements = [
    { id: "placement-1", blockId: "block-1", act: 0, order: 0 },
    { id: "placement-2", blockId: "block-2", act: 1, order: 1 },
    { id: "placement-3", blockId: "block-3", act: 2, order: 2 }
  ];
  const branch = project.canvases[1];
  if (branch.type !== "branch") throw new Error("fixture branch canvas missing");
  branch.acts = structuredClone(acts);
  branch.actBreaks = [1, 2];
  branch.nodes = [
    { id: "node-1", blockId: "block-1", kind: "story", lane: 0, step: 0, act: 0 },
    { id: "node-2", blockId: "block-2", kind: "story", lane: 0, step: 1, act: 1 },
    { id: "node-3", blockId: "block-3", kind: "ending", lane: 0, step: 2, act: 2 }
  ];
  return document;
}

describe("workspace commands", () => {
  test("deletes a story block and all canvas references atomically", () => {
    const source = fixture();
    const result = executeWorkspaceCommand(source, {
      type: "delete-story-block",
      projectId: "project-1",
      blockId: "block-1"
    });
    const project = result.projects[0];
    expect(project.storyBlocks).toEqual([]);
    expect(project.canvases[0].type === "linear" && project.canvases[0].placements).toEqual([]);
    expect(project.canvases[1].type === "branch" && project.canvases[1].nodes).toEqual([]);
    expect(source.projects[0].storyBlocks).toHaveLength(1);
  });

  test("removing a reference keeps the shared story block", () => {
    const result = executeWorkspaceCommand(fixture(), {
      type: "remove-story-block-reference",
      projectId: "project-1",
      canvasId: "linear-1",
      blockId: "block-1"
    });
    expect(result.projects[0].storyBlocks).toHaveLength(1);
    const canvas = result.projects[0].canvases[0];
    expect(canvas.type === "linear" && canvas.placements).toEqual([]);
  });

  test("deleting a character clears story block references", () => {
    const result = executeWorkspaceCommand(fixture(), {
      type: "delete-character",
      projectId: "project-1",
      characterId: "character-1"
    });
    expect(result.projects[0].characters).toEqual([]);
    expect(result.projects[0].storyBlocks[0].characters).toEqual([]);
  });

  test("deletes a game project without touching story projects", () => {
    const source: WorkspaceDocument = {
      ...fixture(),
      schemaVersion: 8,
      activeGameProjectId: "game-1",
      gameProjects: [gameProject("game-1", "Game One"), gameProject("game-2", "Game Two")]
    };
    const result = executeWorkspaceCommand(source, {
      type: "delete-game-project",
      projectId: "game-1"
    });
    expect(result.projects.map((project) => project.id)).toEqual(["project-1"]);
    expect(result.gameProjects.map((project) => project.id)).toEqual(["game-2"]);
    expect(result.activeGameProjectId).toBe("game-2");
    expect(source.gameProjects).toHaveLength(2);
  });

  test("bulk deletes story blocks and all canvas references atomically", () => {
    const source = multiActFixture();
    const result = executeWorkspaceCommand(source, {
      type: "delete-story-blocks",
      projectId: "project-1",
      blockIds: ["block-1", "block-2"]
    });
    const project = result.projects[0];
    expect(project.storyBlocks.map((block) => block.id)).toEqual(["block-3"]);
    expect(project.canvases[0].type === "linear" && project.canvases[0].placements).toEqual([
      { id: "placement-3", blockId: "block-3", act: 2, order: 0 }
    ]);
    expect(project.canvases[1].type === "branch" && project.canvases[1].nodes.map((node) => node.id)).toEqual([
      "node-3"
    ]);
    expect(source.projects[0].storyBlocks).toHaveLength(3);
  });

  test("bulk deletes characters and clears every story block reference", () => {
    const source = multiActFixture();
    const project = source.projects[0];
    project.characters.push({
      id: "character-2",
      name: "Second",
      short: "S",
      color: "#222222",
      role: "",
      goal: "",
      conflict: "",
      arc: ""
    });
    project.storyBlocks.forEach((block) => {
      block.characters = ["character-1", "character-2"];
    });
    const result = executeWorkspaceCommand(source, {
      type: "delete-characters",
      projectId: "project-1",
      characterIds: ["character-1", "character-2"]
    });
    expect(result.projects[0].characters).toEqual([]);
    expect(result.projects[0].storyBlocks.every((block) => block.characters.length === 0)).toBe(true);
  });

  test("inserts an act and shifts linear placements and branch nodes", () => {
    const result = executeWorkspaceCommand(multiActFixture(), {
      type: "insert-act",
      projectId: "project-1",
      canvasId: "linear-1",
      actIndex: 1,
      act: { title: "Inserted", subtitle: "", description: "", color: "#abcdef", capacity: 2 }
    });
    const linear = result.projects[0].canvases[0];
    expect(linear.acts.map((act) => act.title)).toEqual(["One", "Inserted", "Two", "Three"]);
    expect(linear.type === "linear" && linear.placements.map((item) => item.act)).toEqual([0, 2, 3]);

    const branchResult = executeWorkspaceCommand(multiActFixture(), {
      type: "insert-act",
      projectId: "project-1",
      canvasId: "branch-1",
      actIndex: 1,
      act: { title: "Inserted", subtitle: "", description: "", color: "#abcdef", capacity: 2 }
    });
    const branch = branchResult.projects[0].canvases[1];
    expect(branch.type === "branch" && branch.nodes.map((item) => item.act)).toEqual([0, 2, 3]);
  });

  test("deletes an act by merging its content into the previous act", () => {
    const result = executeWorkspaceCommand(multiActFixture(), {
      type: "delete-act",
      projectId: "project-1",
      canvasId: "linear-1",
      actIndex: 1
    });
    const linear = result.projects[0].canvases[0];
    expect(linear.acts.map((act) => act.title)).toEqual(["One", "Three"]);
    expect(linear.type === "linear" && linear.placements.map((item) => item.act)).toEqual([0, 0, 1]);
    expect(linear.acts[0].capacity).toBe(2);

    const branchResult = executeWorkspaceCommand(multiActFixture(), {
      type: "delete-act",
      projectId: "project-1",
      canvasId: "branch-1",
      actIndex: 0
    });
    const branch = branchResult.projects[0].canvases[1];
    expect(branch.type === "branch" && branch.nodes.map((item) => item.act)).toEqual([0, 0, 1]);
  });

  test("replaces the act structure without leaving out-of-range references", () => {
    const result = executeWorkspaceCommand(multiActFixture(), {
      type: "replace-acts",
      projectId: "project-1",
      canvasId: "branch-1",
      acts: [
        { title: "Opening", subtitle: "", description: "", color: "#111111", capacity: 1 },
        { title: "Ending", subtitle: "", description: "", color: "#222222", capacity: 1 }
      ]
    });
    const branch = result.projects[0].canvases[1];
    expect(branch.type === "branch" && branch.nodes.map((item) => item.act)).toEqual([0, 1, 1]);
    expect(branch.acts[1].capacity).toBe(2);
  });

  test("reconnects an existing node after deleting the middle story block", () => {
    const afterDelete = executeWorkspaceCommand(branchChainFixture(), {
      type: "delete-story-block",
      projectId: "project-1",
      blockId: "block-3"
    });
    const afterDeleteBranch = afterDelete.projects[0].canvases[1];
    expect(
      afterDeleteBranch.type === "branch" &&
        afterDeleteBranch.nodes.find((node) => node.id === "node-4")?.step
    ).toBe(2);
    const result = executeWorkspaceCommand(afterDelete, {
      type: "set-branch-successor",
      projectId: "project-1",
      canvasId: "branch-1",
      nodeId: "node-2",
      successorNodeId: "node-4"
    });
    const branch = result.projects[0].canvases[1];
    expect(branch.type === "branch" && branch.edges).toEqual([
      { id: "edge-1", from: "node-1", to: "node-2", label: "" },
      expect.objectContaining({ from: "node-2", to: "node-4" })
    ]);
    expect(
      branch.type === "branch" && branch.nodes.find((node) => node.id === "node-4")?.step
    ).toBe(2);
  });

  test("rejects reconnecting a node when it would create a cycle", () => {
    const source = branchChainFixture();
    const branch = source.projects[0].canvases[1];
    if (branch.type !== "branch") throw new Error("fixture branch canvas missing");
    const firstNode = branch.nodes.find((node) => node.id === "node-1");
    if (firstNode) firstNode.step = 4;
    expect(() =>
      executeWorkspaceCommand(source, {
        type: "set-branch-successor",
        projectId: "project-1",
        canvasId: "branch-1",
        nodeId: "node-3",
        successorNodeId: "node-1"
      })
    ).toThrow("该连接会形成环路");
  });

  test("connects only to a later existing node without moving or copying nodes", () => {
    const source = branchChainFixture();
    const before = source.projects[0].canvases[1];
    if (before.type !== "branch") throw new Error("fixture branch canvas missing");
    const beforePositions = Object.fromEntries(before.nodes.map((node) => [node.id, node.step]));
    const result = executeWorkspaceCommand(source, {
      type: "set-branch-successor",
      projectId: "project-1",
      canvasId: "branch-1",
      nodeId: "node-2",
      successorNodeId: "node-4",
      edgeLabel: "回到主线路"
    });
    const branch = result.projects[0].canvases[1];
    expect(branch.type === "branch" && branch.nodes).toHaveLength(4);
    expect(
      branch.type === "branch" &&
        Object.fromEntries(branch.nodes.map((node) => [node.id, node.step]))
    ).toEqual(beforePositions);
    expect(branch.type === "branch" && branch.edges).toContainEqual(
      expect.objectContaining({
        from: "node-2",
        to: "node-4",
        label: "回到主线路"
      })
    );
  });

  test("rejects connecting to an existing node in the same or an earlier column", () => {
    expect(() =>
      executeWorkspaceCommand(branchChainFixture(), {
        type: "set-branch-successor",
        projectId: "project-1",
        canvasId: "branch-1",
        nodeId: "node-3",
        successorNodeId: "node-2"
      })
    ).toThrow("只能连接到当前节点之后的已有节点");
  });

  test("compacts large empty columns while preserving edge order", () => {
    const source = branchChainFixture();
    const branch = source.projects[0].canvases[1];
    if (branch.type !== "branch") throw new Error("fixture branch canvas missing");
    branch.nodes[1].step = 8;
    branch.nodes[2].step = 15;
    branch.nodes[3].step = 30;
    const result = executeWorkspaceCommand(source, {
      type: "normalize-branch-layout",
      projectId: "project-1",
      canvasId: "branch-1"
    });
    const normalized = result.projects[0].canvases[1];
    expect(
      normalized.type === "branch" && normalized.nodes.map((node) => node.step)
    ).toEqual([0, 1, 2, 3]);
  });

  test("moves an act divider and reassigns branch nodes by step", () => {
    const source = branchChainFixture();
    const branch = source.projects[0].canvases[1];
    if (branch.type !== "branch") throw new Error("fixture branch canvas missing");
    branch.acts = [
      { title: "One", subtitle: "", description: "", color: "#111111", capacity: 2 },
      { title: "Two", subtitle: "", description: "", color: "#222222", capacity: 2 }
    ];
    branch.actBreaks = [2];
    branch.nodes.forEach((node) => {
      node.act = node.step >= 2 ? 1 : 0;
    });

    const result = executeWorkspaceCommand(source, {
      type: "set-branch-act-break",
      projectId: "project-1",
      canvasId: "branch-1",
      actIndex: 1,
      step: 3
    });
    const moved = result.projects[0].canvases[1];
    expect(moved.type === "branch" && moved.actBreaks).toEqual([3]);
    expect(moved.type === "branch" && moved.nodes.map((node) => node.act)).toEqual([0, 0, 0, 1]);
  });

  test("inserts a moved branch node and shifts following columns", () => {
    const source = branchChainFixture();
    const sourceBranch = source.projects[0].canvases[1];
    if (sourceBranch.type !== "branch") throw new Error("fixture branch canvas missing");
    sourceBranch.edges = [];
    const result = executeWorkspaceCommand(source, {
      type: "move-branch-node",
      projectId: "project-1",
      canvasId: "branch-1",
      nodeId: "node-3",
      targetStep: 1
    });
    const branch = result.projects[0].canvases[1];
    expect(
      branch.type === "branch" &&
        Object.fromEntries(branch.nodes.map((node) => [node.id, node.step]))
    ).toEqual({
      "node-1": 0,
      "node-2": 2,
      "node-3": 1,
      "node-4": 3
    });
  });

  test("R6 apply-document removing referenced characters cascades story block references", () => {
    const source = fixture();
    const result = executeWorkspaceCommand(source, {
      type: "apply-document",
      target: "characters",
      projectId: "project-1",
      projectKind: "story",
      canvasId: "",
      doc: { characters: [] }
    });
    expect(result.projects[0].characters).toEqual([]);
    expect(result.projects[0].storyBlocks[0].characters).toEqual([]);
    expect(validateWorkspaceDocument(result).valid).toBe(true);
  });

  test("apply-document passes mapId to map target apply", () => {
    const source = fixture();
    source.gameProjects = [gameProject("game-1", "Game One")];
    source.activeGameProjectId = "game-1";
    const mapId = "game-1-map";
    source.gameProjects[0].game.world.maps[0].points = [
      {
        id: "point-1",
        name: "旧点位",
        x: 0.2,
        y: 0.3,
        kind: "location",
        description: "说明",
        relatedCharacterIds: [],
        relatedStoryBlockIds: []
      }
    ];

    const result = executeWorkspaceCommand(source, {
      type: "apply-document",
      target: "map",
      projectId: "game-1",
      canvasId: "",
      mapId,
      doc: {
        mapName: "世界地图",
        points: [
          {
            id: "point-1",
            name: "新点位",
            kind: "landmark",
            description: "更新后的说明",
            relatedCharacterNames: [],
            relatedStoryBlockNames: []
          }
        ]
      }
    });

    const map = result.gameProjects[0].game.world.maps.find((item) => item.id === mapId);
    expect(map?.points).toHaveLength(1);
    expect(map?.points[0].name).toBe("新点位");
    expect(map?.points[0].kind).toBe("landmark");
    expect(map?.points[0].x).toBe(0.2);
    expect(map?.points[0].y).toBe(0.3);
    expect(validateWorkspaceDocument(result).valid).toBe(true);
  });

  test("apply-document passes templateId to template target apply", () => {
    const source = fixture();
    source.templates = [
      {
        id: "template-1",
        name: "世界观模板",
        summary: "",
        content: "旧内容",
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ];
    source.activeTemplateId = "template-1";

    const result = executeWorkspaceCommand(source, {
      type: "apply-document",
      target: "template",
      projectId: "",
      canvasId: "",
      templateId: "template-1",
      doc: {
        templates: [{ name: "", content: "新模板正文" }]
      }
    });

    expect(result.templates?.[0]?.content).toBe("新模板正文");
    expect(validateWorkspaceDocument(result).valid).toBe(true);
  });
});
