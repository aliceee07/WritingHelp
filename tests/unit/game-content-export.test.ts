import { describe, expect, test } from "vitest";
import {
  generateGameContentExport,
  generateGameContentMarkdown
} from "../../src/application/game-content-export";
import type { GameProject } from "../../src/domain/types";

function gameProjectFixture(): GameProject {
  return {
    id: "game-1",
    name: "雾港旧约",
    logline: "玩家在潮汐城市中调查一场被改写的战争。",
    storyBlocks: [
      {
        id: "block-1",
        title: "抵达雾港",
        summary: "主角在封港前进入城市，发现灯塔失去信号。",
        characters: ["character-1"],
        emotion: 1,
        theory: "开场事件",
        notes: "保留海雾中的低可见度。"
      },
      {
        id: "block-2",
        title: "灯塔谈判",
        summary: "主角与守塔人交换情报，获得第一张旧地图。",
        characters: ["character-1"],
        emotion: 2,
        emotionLabel: "信任上升",
        theory: "关键线索",
        notes: ""
      }
    ],
    canvases: [
      {
        id: "canvas-1",
        name: "主线任务",
        type: "linear",
        acts: [
          {
            title: "开端",
            subtitle: "",
            description: "",
            color: "#000000",
            capacity: 4
          }
        ],
        placements: [
          { id: "placement-2", blockId: "block-2", act: 0, order: 1 },
          { id: "placement-1", blockId: "block-1", act: 0, order: 0 }
        ],
        createdAt: "2026-06-18T00:00:00.000Z",
        updatedAt: "2026-06-18T00:00:00.000Z"
      }
    ],
    activeCanvasId: "canvas-1",
    characters: [
      {
        id: "character-1",
        name: "林潮",
        short: "林",
        color: "#4e83c7",
        role: "调查员",
        goal: "找到战争记录被篡改的证据",
        conflict: "害怕旧案牵连家人",
        arc: "从旁观者变成愿意承担真相的人"
      }
    ],
    notes: [],
    game: {
      activeMapId: "map-world",
      world: {
        overview: "雾港由潮汐机关维持秩序，旧战争的记录被人为删改。",
        history: {
          summary: "三十年前的封港战争改变了城市权力结构。",
          eras: [
            {
              id: "era-1",
              title: "封港年代",
              period: "旧历 30 年前",
              summary: "城市关闭外海航线。",
              events: [
                {
                  id: "event-1",
                  title: "灯塔熄灭",
                  time: "旧历 30 年冬",
                  description: "主灯塔首次停止运转。"
                }
              ]
            }
          ]
        },
        maps: [
          {
            id: "map-world",
            parentId: null,
            level: "world",
            timeSlice: "旧历 30 年后",
            name: "世界地图",
            description: "当前可见区域为雾港群岛。",
            vectorDrawing: {
              width: 100,
              height: 100,
              shapes: [{ id: "marker-1", kind: "marker", x: 0.5, y: 0.5, color: "#000000" }]
            },
            points: [
              {
                id: "point-1",
                name: "旧灯塔",
                x: 0.42,
                y: 0.31,
                kind: "landmark",
                description: "战争档案最后一次出现的位置。",
                relatedCharacterIds: ["character-1"],
                relatedStoryBlockIds: ["block-2"]
              }
            ]
          }
        ]
      }
    },
    createdAt: "2026-06-18T00:00:00.000Z",
    updatedAt: "2026-06-18T00:00:00.000Z"
  };
}

describe("game content export", () => {
  test("exports stable AI and Markdown review JSON without map assets", () => {
    const exportData = generateGameContentExport(
      gameProjectFixture(),
      8,
      "2026-06-18T12:00:00.000Z"
    );

    expect(exportData).toMatchObject({
      format: "actcanvas-game-content",
      version: 1,
      target: "ai-markdown-review",
      exportedAt: "2026-06-18T12:00:00.000Z",
      source: { workspaceSchemaVersion: 8, gameProjectId: "game-1" },
      project: { name: "雾港旧约" }
    });
    expect(exportData.storyboards[0]).toMatchObject({
      name: "主线任务",
      blockIds: ["block-1", "block-2"]
    });
    expect(exportData.storyBlocks).toHaveLength(2);
    expect(exportData.world.maps[0].points[0]).toMatchObject({
      name: "旧灯塔",
      coordinates: { x: 0.42, y: 0.31 },
      relatedStoryBlockIds: ["block-2"]
    });
    expect(exportData.world.maps[0].timeSlice).toBe("旧历 30 年后");
    expect(JSON.stringify(exportData)).not.toContain("vectorDrawing");
    expect(JSON.stringify(exportData)).not.toContain("referenceUrl");
    expect(JSON.stringify(exportData)).not.toContain("referenceAssetId");
  });

  test("renders a readable Markdown review draft from exported JSON", () => {
    const markdown = generateGameContentMarkdown(
      generateGameContentExport(gameProjectFixture(), 8, "2026-06-18T12:00:00.000Z")
    );

    expect(markdown).toContain("# 雾港旧约");
    expect(markdown).toContain("- 导出目标：ai-markdown-review");
    expect(markdown).toContain("## 世界地图");
    expect(markdown).toContain("- 时间切片：旧历 30 年后");
    expect(markdown).toContain("#### 旧灯塔");
    expect(markdown).toContain("- 关联人物：林潮");
    expect(markdown).toContain("## 剧情画板");
    expect(markdown).toContain("#### 1. 抵达雾港");
    expect(markdown).toContain("- 情绪：信任上升");
  });
});
