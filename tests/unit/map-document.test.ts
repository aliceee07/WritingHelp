import { describe, expect, test } from "vitest";
import {
  mapTarget,
  parseMapDocument,
  serializeMapDocument,
  type ParsedMapDocument
} from "../../src/application/document/targets/map";
import type { GameMapPoint, GameProject, WorkspaceDocument } from "../../src/domain/types";

function gameProjectFixture(): GameProject {
  return {
    id: "game-1",
    name: "雾港旧约",
    logline: "玩家在潮汐城市中调查一场被改写的战争。",
    storyBlocks: [
      {
        id: "block-1",
        title: "灯塔熄灭",
        summary: "主灯塔首次停止运转。",
        characters: [],
        emotion: 0,
        theory: "",
        notes: ""
      }
    ],
    canvases: [],
    activeCanvasId: null,
    characters: [
      {
        id: "character-1",
        name: "林砚",
        short: "林",
        color: "#6e89ae",
        role: "主角",
        goal: "查清真相",
        conflict: "习惯用事实保护自己",
        arc: "允许自己做出没有答案的选择"
      }
    ],
    notes: [],
    game: {
      activeMapId: "map-world",
      world: {
        overview: "不应被地图文档修改",
        history: { summary: "", eras: [] },
        maps: [
          {
            id: "map-world",
            parentId: null,
            level: "world",
            name: "世界地图",
            description: "不应被地图文档 apply 修改",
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
                description: "主灯塔首次停止运转后的废墟。",
                linkedMapId: "map-region",
                relatedCharacterIds: ["character-1"],
                relatedStoryBlockIds: ["block-1"]
              },
              {
                id: "point-2",
                name: "外海封锁线",
                x: 0.18,
                y: 0.55,
                kind: "event",
                description: "所有商船被强制返航。",
                relatedCharacterIds: [],
                relatedStoryBlockIds: []
              }
            ]
          },
          {
            id: "map-region",
            parentId: "map-world",
            level: "region",
            name: "雾港区域",
            description: "子地图",
            points: []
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

function mapOf(document: WorkspaceDocument, mapId = "map-world") {
  return gameOf(document).game.world.maps.find((map) => map.id === mapId)!;
}

function pointTextFields(point: GameMapPoint) {
  return {
    name: point.name,
    kind: point.kind,
    description: point.description,
    relatedCharacterIds: point.relatedCharacterIds,
    relatedStoryBlockIds: point.relatedStoryBlockIds
  };
}

function applyParsed(document: WorkspaceDocument, doc: ParsedMapDocument) {
  return mapTarget.apply(document, { projectId: "game-1", mapId: "map-world" }, doc);
}

describe("map document target", () => {
  test("R2 serialize parse apply round trip keeps point text fields verbatim", () => {
    const document = workspaceFixture();
    const project = gameOf(document);
    const map = mapOf(document);
    const markdown = serializeMapDocument(project, map);
    const { doc, issues } = parseMapDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.mapName).toBe("世界地图");
    expect(doc.points).toEqual([
      {
        id: "point-1",
        name: "旧灯塔",
        kind: "landmark",
        description: "主灯塔首次停止运转后的废墟。",
        relatedCharacterNames: ["林砚"],
        relatedStoryBlockNames: ["灯塔熄灭"]
      },
      {
        id: "point-2",
        name: "外海封锁线",
        kind: "event",
        description: "所有商船被强制返航。",
        relatedCharacterNames: [],
        relatedStoryBlockNames: []
      }
    ]);

    const applied = applyParsed(structuredClone(document), doc);
    const appliedMap = mapOf(applied);

    expect(appliedMap.points.map(pointTextFields)).toEqual(map.points.map(pointTextFields));

    const reSerialized = serializeMapDocument(gameOf(applied), appliedMap);
    expect(reSerialized).toBe(markdown);
  });

  test("R2 serialize parse apply round trip keeps map name verbatim", () => {
    const document = workspaceFixture();
    const project = gameOf(document);
    const map = mapOf(document);
    const markdown = serializeMapDocument(project, map);
    const { doc, issues } = parseMapDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.mapName).toBe("世界地图");

    doc.mapName = "重命名后的世界地图";
    const applied = applyParsed(structuredClone(document), doc);
    const appliedMap = mapOf(applied);

    expect(appliedMap.name).toBe("重命名后的世界地图");

    const reSerialized = serializeMapDocument(gameOf(applied), appliedMap);
    expect(reSerialized).toContain("# 地图：重命名后的世界地图");
    expect(parseMapDocument(reSerialized).doc.mapName).toBe("重命名后的世界地图");
  });

  test("R3 apply preserves coordinates, linked map, vector drawing and map metadata", () => {
    const document = workspaceFixture();
    const map = mapOf(document);
    const markdown = serializeMapDocument(gameOf(document), map);
    const { doc } = parseMapDocument(markdown);

    doc.points[0].description = "更新后的说明。";
    const applied = applyParsed(structuredClone(document), doc);
    const appliedMap = mapOf(applied);
    const point = appliedMap.points.find((candidate) => candidate.id === "point-1")!;

    expect(point.x).toBe(0.42);
    expect(point.y).toBe(0.31);
    expect(point.linkedMapId).toBe("map-region");
    expect(appliedMap.description).toBe("不应被地图文档 apply 修改");
    expect(appliedMap.level).toBe("world");
    expect(appliedMap.vectorDrawing?.shapes).toHaveLength(1);
    expect(gameOf(applied).game.world.overview).toBe("不应被地图文档修改");
  });

  test("R6 apply resolves related characters and story blocks by name and ignores unknown names", () => {
    const document = workspaceFixture();
    const markdown = `# 地图：世界地图

## 旧灯塔 <!--point:point-1-->
类型: 地标
关联角色: 林砚、不存在的人
关联剧情: 灯塔熄灭、不存在的剧情

更新后的说明。
`;
    const { doc, issues } = parseMapDocument(markdown);
    expect(issues).toEqual([]);

    const applied = applyParsed(structuredClone(document), doc);
    const point = mapOf(applied).points.find((candidate) => candidate.id === "point-1")!;

    expect(point.relatedCharacterIds).toEqual(["character-1"]);
    expect(point.relatedStoryBlockIds).toEqual(["block-1"]);
    expect(point.description).toBe("更新后的说明。");
  });

  test("R5 apply removes missing points and creates sections without id markers", () => {
    const document = workspaceFixture();
    const markdown = `# 地图：世界地图

## 旧灯塔 <!--point:point-1-->
类型: 地标
关联角色: 林砚
关联剧情: 灯塔熄灭

保留点位。

## 新港口
类型: 地点
关联角色:
关联剧情:

新建点位说明。
`;
    const { doc, issues } = parseMapDocument(markdown);
    expect(issues).toEqual([]);

    const applied = applyParsed(structuredClone(document), doc);
    const points = mapOf(applied).points;

    expect(points).toHaveLength(2);
    expect(points.some((point) => point.id === "point-2")).toBe(false);
    expect(points.find((point) => point.id === "point-1")?.name).toBe("旧灯塔");
    const created = points.find((point) => point.name === "新港口");
    expect(created).toBeDefined();
    expect(created?.id).toMatch(/^point-/);
    expect(created?.description).toBe("新建点位说明。");
    expect(created?.x).toBe(0.5);
    expect(created?.y).toBe(0.5);
  });

  test("R10 parse reports line numbers for invalid structure", () => {
    const markdown = `关联角色: 孤儿字段
# 错误标题
## 点位
类型: 无效类型
`;
    const { doc, issues } = parseMapDocument(markdown);

    expect(issues.length).toBeGreaterThan(0);
    expect(issues.every((issue) => Number.isInteger(issue.line) && issue.line >= 1)).toBe(true);
    expect(issues.some((issue) => issue.line === 1 && issue.message.includes("地图点小节"))).toBe(true);
    expect(issues.some((issue) => issue.message.includes("无效"))).toBe(true);
    expect(doc.points).toHaveLength(1);
  });
});
