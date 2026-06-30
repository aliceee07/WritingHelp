import { describe, expect, test } from "vitest";
import {
  parseWorldDocument,
  serializeWorldDocument,
  worldTarget,
  type ParsedWorldDocument
} from "../../src/application/document/targets/world";
import type { GameProject, WorkspaceDocument } from "../../src/domain/types";

function gameProjectFixture(): GameProject {
  return {
    id: "game-1",
    name: "雾港旧约",
    logline: "玩家在潮汐城市中调查一场被改写的战争。",
    storyBlocks: [],
    canvases: [],
    activeCanvasId: null,
    characters: [],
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
                },
                {
                  id: "event-2",
                  title: "外海封锁",
                  time: "旧历 30 年春",
                  description: "所有商船被强制返航。"
                }
              ]
            },
            {
              id: "era-2",
              title: "重建年代",
              period: "旧历 10 年前",
              summary: "潮汐机关全面接管港口。",
              events: []
            }
          ]
        },
        maps: [
          {
            id: "map-world",
            parentId: null,
            level: "world",
            name: "世界地图",
            description: "不应被文档 apply 修改",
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
                description: "保留",
                relatedCharacterIds: [],
                relatedStoryBlockIds: []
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

function workspaceFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: null,
    projects: [],
    activeGameProjectId: "game-1",
    gameProjects: [gameProjectFixture()]
  };
}

function gameOf(document: WorkspaceDocument): GameProject {
  return document.gameProjects[0];
}

function applyParsed(document: WorkspaceDocument, doc: ParsedWorldDocument) {
  return worldTarget.apply(document, { projectId: "game-1" }, doc);
}

describe("world document R2 round trip", () => {
  test("R2 serialize then parse keeps overview, history, eras and events verbatim", () => {
    const project = gameProjectFixture();
    const markdown = serializeWorldDocument(project);
    const { doc, issues } = parseWorldDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.overview).toBe(project.game.world.overview);
    expect(doc.historySummary).toBe(project.game.world.history.summary);
    expect(doc.eras).toEqual([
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
          },
          {
            id: "event-2",
            title: "外海封锁",
            time: "旧历 30 年春",
            description: "所有商船被强制返航。"
          }
        ]
      },
      {
        id: "era-2",
        title: "重建年代",
        period: "旧历 10 年前",
        summary: "潮汐机关全面接管港口。",
        events: []
      }
    ]);
  });

  test("R2 apply after round trip preserves nested order and text fields", () => {
    const document = workspaceFixture();
    const markdown = serializeWorldDocument(gameOf(document));
    const { doc, issues } = parseWorldDocument(markdown);
    expect(issues).toEqual([]);

    const result = applyParsed(document, doc);
    const reSerialized = serializeWorldDocument(gameOf(result));

    expect(reSerialized).toBe(markdown);
    expect(gameOf(result).game.world.maps[0].description).toBe("不应被文档 apply 修改");
    expect(gameOf(result).game.world.maps[0].vectorDrawing?.shapes).toHaveLength(1);
    expect(gameOf(result).game.world.maps[0].points[0].x).toBe(0.42);
  });
});

describe("world document R5 add and remove entities", () => {
  test("R5 adding an era and an event via apply updates the game project", () => {
    const document = workspaceFixture();
    const { doc } = parseWorldDocument(serializeWorldDocument(gameOf(document)));

    doc.eras.push({
      title: "新纪元",
      period: "未知时期",
      summary: "新纪元的概述。",
      events: [
        {
          title: "新事件",
          time: "某年",
          description: "新事件的描述。"
        }
      ]
    });

    const result = applyParsed(document, doc);
    const world = gameOf(result).game.world;

    expect(world.history.eras).toHaveLength(3);
    const createdEra = world.history.eras.find((era) => era.title === "新纪元");
    expect(createdEra).toBeTruthy();
    expect(createdEra?.id).toMatch(/^era-/);
    expect(createdEra?.period).toBe("未知时期");
    expect(createdEra?.summary).toBe("新纪元的概述。");
    expect(createdEra?.events).toHaveLength(1);
    expect(createdEra?.events[0].title).toBe("新事件");
    expect(createdEra?.events[0].id).toMatch(/^event-/);
  });

  test("R5 removing an era and an event via apply deletes them from the game project", () => {
    const document = workspaceFixture();
    const { doc } = parseWorldDocument(serializeWorldDocument(gameOf(document)));

    doc.eras = doc.eras.filter((era) => era.id !== "era-2");
    const era1 = doc.eras.find((era) => era.id === "era-1");
    if (era1) {
      era1.events = era1.events.filter((event) => event.id !== "event-2");
    }

    const result = applyParsed(document, doc);
    const world = gameOf(result).game.world;

    expect(world.history.eras.map((era) => era.id)).toEqual(["era-1"]);
    expect(world.history.eras[0].events.map((event) => event.id)).toEqual(["event-1"]);
  });

  test("R5 apply adds era and event without markers as new entries", () => {
    const document = workspaceFixture();
    const markdown = `# 世界观

## 历史概述

## 纪元：新纪元

时期: 未知
概述: 新纪元概述

### 事件：新事件

时间: 某年
描述: 新事件描述
`;

    const { doc, issues } = parseWorldDocument(markdown);
    expect(issues).toEqual([]);

    const result = applyParsed(document, doc);
    const world = gameOf(result).game.world;

    const createdEra = world.history.eras.find((era) => era.title === "新纪元");
    expect(createdEra).toBeDefined();
    expect(createdEra?.id).toMatch(/^era-/);
    expect(createdEra?.events).toHaveLength(1);
    expect(createdEra?.events[0].title).toBe("新事件");
    expect(createdEra?.events[0].id).toMatch(/^event-/);
  });
});

describe("world document R10 parse issues", () => {
  test("R10 invalid markdown without a world title returns issues with line numbers and never throws", () => {
    const { doc, issues } = parseWorldDocument("随便写点东西\n没有标题");
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].line).toBeGreaterThan(0);
    expect(issues.some((issue) => issue.message.includes("世界观"))).toBe(true);
    expect(doc.eras).toEqual([]);
    expect(doc.overview).toBe("");
  });

  test("R10 event outside an era reports the offending line number", () => {
    const markdown = [
      "# 世界观",
      "",
      "## 历史概述",
      "",
      "### 事件：孤儿事件 <!--event:orphan-->",
      "时间: 某年",
      "描述: 没有所属纪元。"
    ].join("\n");
    const { issues } = parseWorldDocument(markdown);
    expect(issues.some((issue) => issue.line === 5 && issue.message.includes("没有所属纪元"))).toBe(
      true
    );
  });
});
