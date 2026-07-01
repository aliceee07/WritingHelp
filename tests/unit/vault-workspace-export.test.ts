import { describe, expect, test } from "vitest";
import type { WorkspaceDocument } from "../../src/domain/types";
import {
  compareWorkspaceSemantics,
  exportWorkspaceToVault,
  parseVaultFileSet,
  semanticModelToWorkspaceDocument
} from "../../src/vault";
import { rebuildCanvasFromNarrativeView } from "../../src/vault/json-canvas/narrative-canvas-projector";
import { VaultPath } from "../../src/vault/model/vault-path";

function workspaceFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 3,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "无声之城",
        logline: "沉默与回声",
        storyBlocks: [
          {
            id: "block-1",
            title: "开场",
            summary: "雨夜回宅。",
            characters: ["character-1"],
            emotion: -1,
            theory: "开场",
            notes: "意象"
          }
        ],
        canvases: [
          {
            id: "linear-1",
            name: "主线",
            type: "linear",
            acts: [{ title: "建置", subtitle: "", description: "", color: "#111", capacity: 4 }],
            placements: [{ id: "placement-1", blockId: "block-1", act: 0, order: 0 }],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "linear-1",
        characters: [
          {
            id: "character-1",
            name: "林砚",
            short: "林",
            color: "#000000",
            role: "主角",
            goal: "",
            conflict: "",
            arc: ""
          }
        ],
        notes: [
          {
            id: "note-1",
            title: "伏笔",
            category: "结构",
            content: "雨声",
            pinned: false,
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ],
    activeGameProjectId: "game-1",
    gameProjects: [
      {
        id: "game-1",
        name: "玉门余烬",
        logline: "玉佩传说",
        storyBlocks: [],
        canvases: [],
        activeCanvasId: null,
        characters: [],
        notes: [],
        game: {
          world: {
            overview: "西北荒漠",
            history: {
              summary: "白氏旧事",
              eras: [
                {
                  id: "era-1",
                  title: "白氏旧事",
                  period: "约公元前4000",
                  summary: "封印传说",
                  events: [
                    {
                      id: "event-1",
                      title: "封印",
                      time: "未知",
                      description: "兄弟争妻"
                    }
                  ]
                }
              ]
            },
            maps: [
              {
                id: "map-1",
                parentId: null,
                level: "world",
                name: "世界",
                description: "主世界",
                points: [
                  {
                    id: "point-1",
                    name: "玉门",
                    x: 0.5,
                    y: 0.5,
                    kind: "landmark",
                    description: "关隘",
                    relatedCharacterIds: [],
                    relatedStoryBlockIds: []
                  }
                ]
              }
            ]
          },
          activeMapId: "map-1"
        },
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ],
    templates: [
      {
        id: "template-1",
        name: "参考模板",
        summary: "参考",
        content: "模板正文",
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ],
    activeTemplateId: "template-1"
  };
}

describe("workspace vault export and import", () => {
  test("export produces readable markdown files without writing disk", () => {
    const exported = exportWorkspaceToVault(workspaceFixture(), "vault-test");
    expect(exported.fileSet.manifest.path.toString()).toBe("ActCanvas.md");
    expect(exported.fileSet.files.length).toBeGreaterThan(0);
    expect(exported.fileSet.files.every((file) => file.content.startsWith("---"))).toBe(true);
    expect(exported.fileSet.canvasFiles.length).toBeGreaterThan(0);
  });

  test("WorkspaceDocument -> VaultFileSet -> model semantic compare passes", () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const parsed = parseVaultFileSet(exported.fileSet);
    expect(parsed.errors).toEqual([]);
    const rebuilt = semanticModelToWorkspaceDocument(parsed.model);
    const issues = compareWorkspaceSemantics(source, rebuilt);
    expect(issues).toEqual([]);
    expect(rebuilt.projects[0].storyBlocks[0].title).toBe("开场");
    expect(rebuilt.gameProjects[0].game.world.maps[0].points[0].name).toBe("玉门");
    expect(rebuilt.templates?.[0].content).toBe("模板正文");
  });

  test("deleting canvas file can rebuild equivalent base layout from narrative view", () => {
    const exported = exportWorkspaceToVault(workspaceFixture());
    const parsed = parseVaultFileSet(exported.fileSet);
    const project = parsed.model.projects[0];
    const view = project.narrativeViews[0].file;
    const scenePaths = new Map<string, VaultPath>(
      project.scenes.map((scene: { file: { id: string }; path: VaultPath }) => [scene.file.id, scene.path])
    );
    const rebuilt = rebuildCanvasFromNarrativeView(view, scenePaths);
    expect(rebuilt.nodes.length).toBe(1);
    expect(rebuilt.nodes[0].id).toBe("placement-1");
  });

  test("supports Chinese path segments", () => {
    const exported = exportWorkspaceToVault(workspaceFixture());
    const chinesePath = exported.fileSet.files.find((file: { path: VaultPath }) =>
      file.path.toString().includes("无声之城")
    );
    expect(chinesePath).toBeDefined();
    expect(() => VaultPath.fromString(chinesePath!.path.toString())).not.toThrow();
  });
});
