import type { WorkspaceDocument } from "../../../src/domain/types";

export function workspaceFixture(): WorkspaceDocument {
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
            emotionLabel: "压抑",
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
