import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createCharacterFile,
  createSceneFile,
  createNoteFile,
  createProjectFile,
  createNarrativeViewFile,
  createTemplateFile,
  parseCharacterFile,
  parseSceneFile,
  parseNoteFile,
  parseProjectFile,
  parseNarrativeViewFile,
  parseTemplateFile,
  serializeCharacterFile,
  serializeSceneFile,
  serializeNoteFile,
  serializeProjectFile,
  serializeNarrativeViewFile,
  serializeTemplateFile
} from "../../src/vault/codec";
import { USER_ZONE_MARKER } from "../../src/vault/codec/markdown-body";

describe("vault entity codec round trip", () => {
  test("project parse(serialize) is semantically equivalent", () => {
    const entity = createProjectFile({
      id: "project-1",
      projectKind: "drama",
      name: "玉门余烬",
      logline: "玩家受托取回玉佩。",
      createdAt: "2026-06-10T00:00:00.000Z",
      updatedAt: "2026-06-10T00:00:00.000Z",
      body: "用户自定义段落"
    });
    const serialized = serializeProjectFile(entity);
    const parsed = parseProjectFile(serialized);
    expect(parsed.ok).toBe(true);
    expect(parsed.value?.name).toBe(entity.name);
    expect(parsed.value?.logline).toBe(entity.logline);
    expect(parsed.value?.body).toBe(entity.body);
    expect(parsed.value?.id).toBe(entity.id);
  });

  test("character preserves unknown frontmatter and user body", () => {
    const entity = createCharacterFile({
      id: "char-1",
      projectId: "project-1",
      name: "白行舟",
      short: "白",
      color: "#4e83c7",
      role: "主角",
      goal: "找回玉佩",
      conflict: "被传说束缚",
      arc: "从信到疑",
      body: "用户手写人物小传",
      extra: { "obsidian-note": "imported" }
    });
    const serialized = serializeCharacterFile(entity);
    expect(serialized).toContain("obsidian-note");
    const parsed = parseCharacterFile(serialized);
    expect(parsed.ok).toBe(true);
    expect(parsed.value?.extra["obsidian-note"]).toBe("imported");
    expect(parsed.value?.body).toBe("用户手写人物小传");
    expect(parsed.value?.goal).toBe(entity.goal);
  });

  test("scene round trip with managed sections and user zone", () => {
    const entity = createSceneFile({
      id: "scene-1",
      projectId: "project-1",
      title: "茶棚演旧戏",
      summary: "说书人演旧戏。",
      characters: ["char-1"],
      emotion: 2,
      theory: "开场",
      sections: {
        场景目标: "建立民间版本",
        正文: "说书人演旧戏。",
        创作备注: "注意节奏"
      },
      userBody: "## 用户附录\n自由发挥"
    });
    const serialized = serializeSceneFile(entity);
    expect(serialized).toContain(USER_ZONE_MARKER);
    const parsed = parseSceneFile(serialized);
    expect(parsed.ok).toBe(true);
    expect(parsed.value?.sections["场景目标"]).toBe("建立民间版本");
    expect(parsed.value?.userBody).toContain("用户附录");
    expect(parsed.value?.characters).toEqual(["char-1"]);
  });

  test("narrative view linear round trip", () => {
    const entity = createNarrativeViewFile({
      id: "view-1",
      projectId: "project-1",
      viewKind: "linear",
      name: "主线",
      canvasFile: "主线.canvas",
      acts: [{ title: "建置", subtitle: "", description: "", color: "#111", capacity: 4 }],
      createdAt: "2026-06-10T00:00:00.000Z",
      updatedAt: "2026-06-10T00:00:00.000Z",
      placements: [{ id: "p1", blockId: "scene-1", act: 0, order: 0 }],
      body: ""
    });
    const parsed = parseNarrativeViewFile(serializeNarrativeViewFile(entity));
    expect(parsed.ok).toBe(true);
    expect(parsed.value?.placements).toEqual(entity.placements);
    expect(parsed.value?.viewKind).toBe("linear");
  });

  test("note and template round trip", () => {
    const note = createNoteFile({
      id: "note-1",
      projectId: "project-1",
      title: "伏笔清单",
      category: "结构",
      pinned: true,
      updatedAt: "2026-06-10T00:00:00.000Z",
      body: "- 玉佩来源\n- 兄弟争妻"
    });
    const noteParsed = parseNoteFile(serializeNoteFile(note));
    expect(noteParsed.ok).toBe(true);
    expect(noteParsed.value?.body).toBe(note.body);

    const template = createTemplateFile({
      id: "tpl-1",
      name: "西方历史参考",
      summary: "参考模板",
      createdAt: "2026-06-10T00:00:00.000Z",
      updatedAt: "2026-06-10T00:00:00.000Z",
      body: "## 参考\n罗马帝国..."
    });
    const templateParsed = parseTemplateFile(serializeTemplateFile(template));
    expect(templateParsed.ok).toBe(true);
    expect(templateParsed.value?.body).toBe(template.body);
  });

  test("CRLF and Unicode paths survive serialization", () => {
    const entity = createSceneFile({
      id: "scene-unicode",
      projectId: "project-1",
      title: "中文场景 🎭",
      summary: "摘要",
      characters: [],
      emotion: 0,
      theory: "",
      sections: { 正文: "内容" },
      userBody: ""
    });
    const serialized = serializeSceneFile(entity, "crlf");
    expect(serialized.includes("\r\n")).toBe(true);
    const parsed = parseSceneFile(serialized, "项目/玉门余烬/场景/中文场景.md");
    expect(parsed.ok).toBe(true);
    expect(parsed.value?.title).toBe("中文场景 🎭");
  });

  test("fixture preserves custom frontmatter and user zone", () => {
    const content = readFileSync(
      resolve("tests/fixtures/vault/scene-with-user-zone.md"),
      "utf-8"
    );
    const parsed = parseSceneFile(content);
    expect(parsed.ok).toBe(true);
    expect(parsed.value?.extra["custom-field"]).toBe("preserved");
    expect(parsed.value?.userBody).toContain("用户附录");
    const roundTrip = serializeSceneFile(parsed.value!);
    expect(roundTrip).toContain("custom-field");
    expect(roundTrip).toContain("用户附录");
  });
});
