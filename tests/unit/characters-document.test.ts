import { describe, expect, test } from "vitest";
import {
  charactersTarget,
  parseCharactersDocument,
  serializeCharactersDocument
} from "../../src/application/document/targets/characters";
import type { Character, GameProject, Project, WorkspaceDocument } from "../../src/domain/types";
import { executeWorkspaceCommand } from "../../src/application/commands/workspace";
import { previewDocumentDeletions } from "../../src/application/document/deletion-preview";
import { validateWorkspaceDocument } from "../../src/domain/invariants";

function characterFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "无声之城",
        logline: "",
        storyBlocks: [],
        canvases: [],
        activeCanvasId: null,
        characters: [
          {
            id: "character-1",
            name: "林砚",
            short: "林",
            color: "#6e89ae",
            role: "主角 · 港口测绘员",
            goal: "查清父亲失踪与来信之间的真相",
            conflict: "她习惯用事实保护自己，却必须接受有些告别无法被证明。",
            arc: "从等待父亲给出答案，到允许自己做出没有答案的选择。"
          },
          {
            id: "character-2",
            name: "母亲",
            short: "母",
            color: "#a47783",
            role: "情感锚点",
            goal: "让女儿停止追逐一个可能不存在的答案",
            conflict: "她的沉默既是保护，也是对丈夫秘密的共谋。",
            arc: "从回避旧事，到允许女儿以自己的方式告别。"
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

function projectOf(document: WorkspaceDocument): Project {
  return document.projects[0];
}

function textFields(character: Character) {
  return {
    name: character.name,
    role: character.role,
    goal: character.goal,
    conflict: character.conflict,
    arc: character.arc
  };
}

describe("characters document target", () => {
  test("R2 serialize parse apply round trip keeps text fields verbatim", () => {
    const source = characterFixture();
    const project = projectOf(source);
    const markdown = serializeCharactersDocument(project);
    const { doc, issues } = parseCharactersDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.characters).toEqual([
      {
        id: "character-1",
        name: "林砚",
        role: "主角 · 港口测绘员",
        goal: "查清父亲失踪与来信之间的真相",
        conflict: "她习惯用事实保护自己，却必须接受有些告别无法被证明。",
        arc: "从等待父亲给出答案，到允许自己做出没有答案的选择。"
      },
      {
        id: "character-2",
        name: "母亲",
        role: "情感锚点",
        goal: "让女儿停止追逐一个可能不存在的答案",
        conflict: "她的沉默既是保护，也是对丈夫秘密的共谋。",
        arc: "从回避旧事，到允许女儿以自己的方式告别。"
      }
    ]);

    const applied = charactersTarget.apply(
      structuredClone(source),
      { projectId: "project-1", projectKind: "story" },
      doc
    );
    const appliedProject = projectOf(applied);

    expect(appliedProject.characters.map(textFields)).toEqual(project.characters.map(textFields));
  });

  test("R3 apply preserves non-text fields such as color and short", () => {
    const source = characterFixture();
    const project = projectOf(source);
    const markdown = serializeCharactersDocument(project);
    const { doc } = parseCharactersDocument(markdown);

    const applied = charactersTarget.apply(
      structuredClone(source),
      { projectId: "project-1", projectKind: "story" },
      doc
    );
    const appliedProject = projectOf(applied);

    expect(appliedProject.characters[0].color).toBe("#6e89ae");
    expect(appliedProject.characters[0].short).toBe("林");
    expect(appliedProject.characters[1].color).toBe("#a47783");
    expect(appliedProject.characters[1].short).toBe("母");
  });

  test("R5 apply removes missing characters and creates sections without id markers", () => {
    const source = characterFixture();
    const markdown = `# 角色

## 林砚 <!--char:character-1-->
定位: 主角 · 港口测绘员
外在目标: 查清父亲失踪与来信之间的真相
内在冲突: 她习惯用事实保护自己，却必须接受有些告别无法被证明。
人物弧光: 从等待父亲给出答案，到允许自己做出没有答案的选择。

## 新人
定位: 盟友
外在目标: 协助调查
内在冲突: 害怕卷入风波
人物弧光: 从旁观到参与
`;
    const { doc, issues } = parseCharactersDocument(markdown);
    expect(issues).toEqual([]);

    const applied = charactersTarget.apply(
      structuredClone(source),
      { projectId: "project-1", projectKind: "story" },
      doc
    );
    const appliedProject = projectOf(applied);

    expect(appliedProject.characters).toHaveLength(2);
    expect(appliedProject.characters.some((character) => character.id === "character-2")).toBe(false);
    expect(appliedProject.characters.find((character) => character.id === "character-1")?.name).toBe("林砚");
    expect(appliedProject.characters.find((character) => character.name === "新人")?.role).toBe("盟友");
  });

  test("R10 parse reports line numbers for invalid structure", () => {
    const markdown = `定位: 孤儿字段
# 错误标题
### 太深
`;
    const { issues } = parseCharactersDocument(markdown);

    expect(issues.length).toBeGreaterThan(0);
    expect(issues.every((issue) => Number.isInteger(issue.line) && issue.line >= 1)).toBe(true);
    expect(issues.some((issue) => issue.line === 1)).toBe(true);
    expect(issues.some((issue) => issue.message.includes("定位"))).toBe(true);
  });
});

function gameCharacterFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: null,
    projects: [],
    activeGameProjectId: "game-1",
    gameProjects: [
      {
        id: "game-1",
        name: "雾港旧约",
        logline: "",
        storyBlocks: [
          {
            id: "story-1",
            title: "抵达雾港",
            summary: "",
            characters: ["char-1", "char-2"],
            emotion: 0,
            theory: "未标记",
            notes: ""
          }
        ],
        canvases: [],
        activeCanvasId: null,
        characters: [
          {
            id: "char-1",
            name: "林潮",
            short: "林",
            color: "#4e83c7",
            role: "调查员",
            goal: "找到战争记录被篡改的证据",
            conflict: "害怕旧案牵连家人",
            arc: "从旁观者变成愿意承担真相的人"
          },
          {
            id: "char-2",
            name: "老灯塔守",
            short: "守",
            color: "#c39a38",
            role: "线索提供者",
            goal: "守住最后一份档案",
            conflict: "知道真相却不敢开口",
            arc: "从沉默到作证"
          }
        ],
        notes: [],
        game: {
          activeMapId: "map-1",
          world: {
            overview: "",
            history: { summary: "", eras: [] },
            maps: [
              {
                id: "map-1",
                parentId: null,
                level: "world",
                name: "雾港群岛",
                description: "",
                points: [
                  {
                    id: "point-1",
                    name: "旧灯塔",
                    x: 0.42,
                    y: 0.31,
                    kind: "landmark",
                    description: "",
                    relatedCharacterIds: ["char-1"],
                    relatedStoryBlockIds: ["story-1"]
                  }
                ]
              }
            ]
          }
        },
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ]
  };
}

function gameProjectOf(document: WorkspaceDocument): GameProject {
  return document.gameProjects[0];
}

describe("game characters document target", () => {
  test("serialize parse apply round trip keeps game character text fields", () => {
    const source = gameCharacterFixture();
    const project = gameProjectOf(source);
    const markdown = serializeCharactersDocument(project);
    const { doc, issues } = parseCharactersDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.characters).toHaveLength(2);

    const applied = charactersTarget.apply(
      structuredClone(source),
      { projectId: "game-1", projectKind: "game" },
      doc
    );
    const appliedProject = gameProjectOf(applied);

    expect(appliedProject.characters.map(textFields)).toEqual(project.characters.map(textFields));
    expect(validateWorkspaceDocument(applied).valid).toBe(true);
  });

  test("apply updates, adds, and removes game characters", () => {
    const source = gameCharacterFixture();
    const markdown = `# 角色

## 林潮 <!--char:char-1-->
定位: 资深调查员
外在目标: 找到战争记录被篡改的证据
内在冲突: 害怕旧案牵连家人
人物弧光: 从旁观者变成愿意承担真相的人

## 新向导
定位: 本地引路人
外在目标: 带主角穿过封锁区
内在冲突: 不信任外来者
人物弧光: 从戒备到协作
`;
    const { doc, issues } = parseCharactersDocument(markdown);
    expect(issues).toEqual([]);

    const applied = charactersTarget.apply(
      structuredClone(source),
      { projectId: "game-1", projectKind: "game" },
      doc
    );
    const project = gameProjectOf(applied);

    expect(project.characters).toHaveLength(2);
    expect(project.characters.some((character) => character.id === "char-2")).toBe(false);
    expect(project.characters.find((character) => character.id === "char-1")?.role).toBe("资深调查员");
    expect(project.characters.find((character) => character.name === "新向导")?.goal).toContain("封锁区");
  });

  test("apply-document removes game characters and cascades story and map references", () => {
    const source = gameCharacterFixture();
    const result = executeWorkspaceCommand(source, {
      type: "apply-document",
      target: "characters",
      projectId: "game-1",
      projectKind: "game",
      canvasId: "",
      doc: {
        characters: [
          {
            id: "char-1",
            name: "林潮",
            role: "调查员",
            goal: "找到战争记录被篡改的证据",
            conflict: "害怕旧案牵连家人",
            arc: "从旁观者变成愿意承担真相的人"
          }
        ]
      }
    });

    const project = result.gameProjects[0];
    expect(project.characters).toHaveLength(1);
    expect(project.storyBlocks[0].characters).toEqual(["char-1"]);
    expect(project.game.world.maps[0].points[0].relatedCharacterIds).toEqual(["char-1"]);
    expect(validateWorkspaceDocument(result).valid).toBe(true);
  });

  test("deletion preview counts game story block and map point references", () => {
    const source = gameCharacterFixture();
    const preview = previewDocumentDeletions(
      "characters",
      source,
      { projectId: "game-1", projectKind: "game" },
      { characters: [{ id: "char-1", name: "林潮", role: "", goal: "", conflict: "", arc: "" }] }
    );

    expect(preview.totalCount).toBe(1);
    expect(preview.characterIds).toEqual(["char-2"]);
    expect(preview.characterReferenceImpact).toMatchObject({
      storyBlockReferenceCount: 1,
      mapPointReferenceCount: 0
    });
  });

  test("invalid markdown issues do not mutate workspace when apply is skipped", () => {
    const source = gameCharacterFixture();
    const before = structuredClone(source);
    const { issues } = parseCharactersDocument(`定位: 孤儿字段\n# 错误标题\n`);
    expect(issues.length).toBeGreaterThan(0);
    expect(source).toEqual(before);
  });

  test("game context does not resolve story project with same id", () => {
    const source = gameCharacterFixture();
    source.projects = [
      {
        id: "game-1",
        name: "同名戏剧作品",
        logline: "",
        storyBlocks: [],
        canvases: [],
        activeCanvasId: null,
        characters: [{ id: "story-only", name: "戏剧角色", short: "戏", color: "", role: "", goal: "", conflict: "", arc: "" }],
        notes: [],
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ];
    source.activeProjectId = "game-1";

    expect(() =>
      charactersTarget.serialize(source, { projectId: "game-1", projectKind: "game" })
    ).not.toThrow();
    const markdown = charactersTarget.serialize(source, { projectId: "game-1", projectKind: "game" });
    expect(markdown).toContain("林潮");
    expect(markdown).not.toContain("戏剧角色");
  });
});
