import { describe, expect, test } from "vitest";
import { migrateWorkspaceDocument } from "../../src/persistence/migrations";
import { UnsupportedSchemaVersionError } from "../../src/domain/schema-version";

describe("migrateWorkspaceDocument", () => {
  test("migrates legacy project blocks into a linear canvas", () => {
    const result = migrateWorkspaceDocument(
      {
        activeProjectId: "project-1",
        projects: [
          {
            id: "project-1",
            name: "Legacy",
            acts: [{ title: "Act", subtitle: "", description: "", color: "#000", capacity: 4 }],
            blocks: [
              {
                id: "block-1",
                act: 0,
                title: "Block",
                summary: "",
                characters: [],
                emotion: 0,
                theory: "未标记",
                notes: ""
              }
            ],
            characters: [],
            notes: []
          }
        ]
      },
      "2026-06-10T00:00:00.000Z"
    );

    expect(result.schemaVersion).toBe(8);
    expect(result.gameProjects).toEqual([]);
    expect(result.activeGameProjectId).toBeNull();
    expect(result.projects[0].storyBlocks[0].id).toBe("block-1");
    const canvas = result.projects[0].canvases[0];
    expect(canvas.type).toBe("linear");
    expect(canvas.type === "linear" && canvas.placements[0].blockId).toBe("block-1");
  });

  test("derives act dividers for saved branch canvases that predate them", () => {
    const result = migrateWorkspaceDocument({
      activeProjectId: "project-1",
      projects: [
        {
          id: "project-1",
          name: "Legacy Branch",
          logline: "",
          storyBlocks: [
            {
              id: "block-1",
              title: "One",
              summary: "",
              characters: [],
              emotion: 0,
              theory: "未标记",
              notes: ""
            },
            {
              id: "block-2",
              title: "Two",
              summary: "",
              characters: [],
              emotion: 0,
              theory: "未标记",
              notes: ""
            }
          ],
          canvases: [
            {
              id: "branch-1",
              name: "Branch",
              type: "branch",
              acts: [
                { title: "One", subtitle: "", description: "", color: "#111111", capacity: 1 },
                { title: "Two", subtitle: "", description: "", color: "#222222", capacity: 1 }
              ],
              nodes: [
                { id: "node-1", blockId: "block-1", kind: "story", lane: 0, step: 0, act: 0 },
                { id: "node-2", blockId: "block-2", kind: "ending", lane: 0, step: 4, act: 1 }
              ],
              edges: [{ id: "edge-1", from: "node-1", to: "node-2", label: "" }],
              routeSelections: {},
              createdAt: "2026-06-10T00:00:00.000Z",
              updatedAt: "2026-06-10T00:00:00.000Z"
            }
          ],
          activeCanvasId: "branch-1",
          characters: [],
          notes: [],
          createdAt: "2026-06-10T00:00:00.000Z",
          updatedAt: "2026-06-10T00:00:00.000Z"
        }
      ]
    });

    const canvas = result.projects[0].canvases[0];
    expect(canvas.type === "branch" && canvas.actBreaks).toEqual([1]);
    expect(canvas.type === "branch" && canvas.nodes.map((node) => node.act)).toEqual([0, 1]);
  });

  test("preserves game projects in a separate v8 memory area and strips image references", () => {
    const result = migrateWorkspaceDocument(
      {
        schemaVersion: 8,
        revision: 2,
        activeProjectId: null,
        projects: [],
        activeGameProjectId: "game-1",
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
              activeMapId: "map-world",
              world: {
                overview: "Overview",
                history: { summary: "", eras: [] },
                maps: [
                  {
                    id: "map-world",
                    parentId: null,
                    level: "world",
                    name: "World",
                    description: "",
                    referenceAssetId: "forbidden-asset",
                    referenceUrl: "https://example.invalid/map.png",
                    vectorDrawing: {
                      width: 100,
                      height: 100,
                      shapes: [{ id: "marker-1", kind: "marker", x: 0.5, y: 0.5, color: "#000000" }]
                    },
                    points: []
                  }
                ]
              }
            },
            createdAt: "2026-06-17T00:00:00.000Z",
            updatedAt: "2026-06-17T00:00:00.000Z"
          }
        ]
      },
      "2026-06-17T00:00:00.000Z"
    );

    expect(result.schemaVersion).toBe(8);
    expect(result.activeGameProjectId).toBe("game-1");
    const map = result.gameProjects?.[0].game.world.maps[0] as unknown as Record<string, unknown>;
    expect(map.referenceAssetId).toBeUndefined();
    expect(map.referenceUrl).toBeUndefined();
    expect(map.vectorDrawing).toEqual(
      expect.objectContaining({
        width: 100,
        height: 100
      })
    );
  });

  test("normalizes saved templates and restores the active template", () => {
    const result = migrateWorkspaceDocument(
      {
        schemaVersion: 8,
        revision: 1,
        activeProjectId: null,
        projects: [],
        activeGameProjectId: null,
        gameProjects: [],
        activeTemplateId: "template-1",
        templates: [{ id: "template-1", name: "World guide", summary: "A guide", content: "Reusable notes" }]
      },
      "2026-06-24T00:00:00.000Z"
    );

    expect(result.activeTemplateId).toBe("template-1");
    expect(result.templates).toEqual([
      expect.objectContaining({
        id: "template-1",
        name: "World guide",
        content: "Reusable notes",
        createdAt: "2026-06-24T00:00:00.000Z"
      })
    ]);
  });

  test("rejects future schema versions without rewriting source data", () => {
    const future = {
      schemaVersion: 9,
      revision: 3,
      activeProjectId: null,
      projects: [],
      activeGameProjectId: null,
      gameProjects: []
    };
    expect(() => migrateWorkspaceDocument(future)).toThrow(UnsupportedSchemaVersionError);
    expect(future.schemaVersion).toBe(9);
  });
});
