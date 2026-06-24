import { describe, expect, test } from "vitest";
import { validateWorkspaceDocument } from "../../src/domain/invariants";
import type { WorkspaceDocument } from "../../src/domain/types";

function workspace(): WorkspaceDocument {
  return {
    schemaVersion: 8,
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
    ],
    activeGameProjectId: null,
    gameProjects: []
  };
}

describe("validateWorkspaceDocument", () => {
  test("accepts a consistent workspace", () => {
    expect(validateWorkspaceDocument(workspace())).toEqual({ valid: true, issues: [] });
  });

  test("accepts valid templates and rejects invalid active template references", () => {
    const validDocument: WorkspaceDocument = {
      ...workspace(),
      templates: [
        {
          id: "template-1",
          name: "World guide",
          summary: "A guide",
          content: "Reusable notes",
          createdAt: "2026-06-24T00:00:00.000Z",
          updatedAt: "2026-06-24T00:00:00.000Z"
        }
      ],
      activeTemplateId: "template-1"
    };
    expect(validateWorkspaceDocument(validDocument)).toEqual({ valid: true, issues: [] });

    validDocument.activeTemplateId = "missing-template";
    expect(validateWorkspaceDocument(validDocument).issues.map((issue) => issue.code)).toContain(
      "invalid-active-template"
    );
  });

  test("rejects unsupported schemas and missing game project fields", () => {
    const document = {
      ...workspace(),
      schemaVersion: 9,
      gameProjects: undefined
    } as unknown as WorkspaceDocument;
    const codes = validateWorkspaceDocument(document).issues.map((issue) => issue.code);
    expect(codes).toContain("unsupported-schema-version");
    expect(codes).toContain("missing-game-projects");

    const missingActive = {
      ...workspace(),
      activeGameProjectId: undefined
    } as unknown as WorkspaceDocument;
    expect(validateWorkspaceDocument(missingActive).issues.map((issue) => issue.code)).toContain(
      "missing-active-game-project"
    );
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

  test("accepts a valid v8 game project in a separate memory area", () => {
    const document = {
      ...workspace(),
      schemaVersion: 8,
      activeGameProjectId: "game-1",
      gameProjects: [
        {
          id: "game-1",
          name: "Game",
          logline: "",
          storyBlocks: [
            {
              id: "game-block-1",
              title: "Quest",
              summary: "",
              characters: ["game-character-1"],
              emotion: 0,
              theory: "未标记",
              notes: ""
            }
          ],
          canvases: [],
          activeCanvasId: null,
          characters: [
            {
              id: "game-character-1",
              name: "NPC",
              short: "N",
              color: "#123456",
              role: "",
              goal: "",
              conflict: "",
              arc: ""
            }
          ],
          notes: [],
          game: {
            activeMapId: "map-world",
            world: {
              overview: "",
              history: { summary: "", eras: [] },
              maps: [
                {
                  id: "map-world",
                  parentId: null,
                  level: "world",
                  name: "World",
                  description: "",
                  vectorDrawing: {
                    width: 100,
                    height: 100,
                    shapes: [
                      { id: "marker-1", kind: "marker", x: 0.5, y: 0.5, color: "#000000" }
                    ]
                  },
                  points: [
                    {
                      id: "point-1",
                      name: "Town",
                      x: 0.4,
                      y: 0.6,
                      kind: "location",
                      description: "",
                      relatedCharacterIds: ["game-character-1"],
                      relatedStoryBlockIds: ["game-block-1"]
                    }
                  ]
                }
              ]
            }
          },
          createdAt: "2026-06-17T00:00:00.000Z",
          updatedAt: "2026-06-17T00:00:00.000Z"
        }
      ]
    };

    expect(validateWorkspaceDocument(document)).toEqual({ valid: true, issues: [] });
  });

  test("rejects invalid game map references and forbidden image fields", () => {
    const document: WorkspaceDocument = {
      ...workspace(),
      schemaVersion: 8,
      activeGameProjectId: "missing-game",
      gameProjects: [
        {
          id: "game-1",
          name: "Game",
          logline: "",
          storyBlocks: [],
          canvases: [],
          activeCanvasId: null,
          characters: [],
          notes: [],
          game: {
            activeMapId: "missing-map",
            world: {
              overview: "",
              history: { summary: "", eras: [] },
              maps: [
                {
                  id: "map-region",
                  parentId: null,
                  level: "region",
                  name: "Region",
                  description: "",
                  referenceUrl: "https://example.invalid/map.png",
                  points: [
                    {
                      id: "point-1",
                      name: "Bad Point",
                      x: 2,
                      y: -1,
                      kind: "location",
                      description: "",
                      linkedMapId: "missing-map",
                      relatedCharacterIds: ["missing-character"],
                      relatedStoryBlockIds: ["missing-block"]
                    }
                  ]
                }
              ]
            }
          },
          createdAt: "2026-06-17T00:00:00.000Z",
          updatedAt: "2026-06-17T00:00:00.000Z"
        }
      ]
    } as unknown as WorkspaceDocument;

    const codes = validateWorkspaceDocument(document).issues.map((issue) => issue.code);
    expect(codes).toContain("invalid-active-game-project");
    expect(codes).toContain("invalid-active-map");
    expect(codes).toContain("invalid-map-parent");
    expect(codes).toContain("map-image-reference-forbidden");
    expect(codes).toContain("invalid-map-point-coordinate");
    expect(codes).toContain("orphan-linked-map");
    expect(codes).toContain("orphan-map-character");
    expect(codes).toContain("orphan-map-story-block");
  });

  test("returns validation issues instead of throwing for malformed list items", () => {
    const document = {
      ...workspace(),
      projects: [
        null,
        {
          ...workspace().projects[0],
          storyBlocks: [null],
          canvases: [null],
          notes: [null]
        }
      ],
      gameProjects: [
        null,
        {
          id: "game-1",
          name: "Game",
          logline: "",
          storyBlocks: [],
          canvases: [],
          activeCanvasId: null,
          characters: [],
          notes: [],
          game: {
            activeMapId: null,
            world: {
              overview: "",
              history: { summary: "", eras: [] },
              maps: [
                null,
                {
                  id: "map-world",
                  parentId: null,
                  level: "world",
                  name: "World",
                  description: "",
                  points: [null]
                }
              ]
            }
          },
          createdAt: "2026-06-17T00:00:00.000Z",
          updatedAt: "2026-06-17T00:00:00.000Z"
        }
      ]
    };

    expect(() => validateWorkspaceDocument(document)).not.toThrow();
    const codes = validateWorkspaceDocument(document).issues.map((issue) => issue.code);
    expect(codes).toContain("invalid-project");
    expect(codes).toContain("invalid-item");
    expect(codes).toContain("invalid-canvas");
    expect(codes).toContain("invalid-map-point");
  });
});
