import { describe, expect, test } from "vitest";
import {
  notesTarget,
  parseNotesDocument,
  serializeNotesDocument
} from "../../src/application/document/targets/notes";
import type { Note, Project, WorkspaceDocument } from "../../src/domain/types";

function notesFixture(): WorkspaceDocument {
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
        characters: [],
        notes: [
          {
            id: "note-1",
            title: "雾的规则",
            category: "世界观",
            content: "雾不会制造幻觉，它只会让被压抑的记忆以可见形式重新出现。\n越接近真相，导航设备越可靠。",
            pinned: true,
            updatedAt: "2026-06-09T12:00:00.000Z"
          },
          {
            id: "note-2",
            title: "中点需要一个不可逆证据",
            category: "待解决",
            content: "沉船坐标不能只是又一条线索。",
            pinned: false,
            updatedAt: "2026-06-08T16:30:00.000Z"
          },
          {
            id: "note-3",
            title: "林砚与苏荻的关系节奏",
            category: "人物",
            content: "",
            pinned: false,
            updatedAt: "2026-06-07T09:15:00.000Z"
          }
        ],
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

function noteById(notes: Note[], id: string): Note | undefined {
  return notes.find((note) => note.id === id);
}

describe("notes document target", () => {
  test("R2 serialize then parse keeps title/category/content verbatim", () => {
    const document = notesFixture();
    const project = projectOf(document);
    const markdown = serializeNotesDocument(project);
    const { doc, issues } = parseNotesDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.notes).toHaveLength(project.notes.length);
    doc.notes.forEach((entry, index) => {
      const source = project.notes[index];
      expect(entry.id).toBe(source.id);
      expect(entry.title).toBe(source.title);
      expect(entry.category).toBe(source.category);
      expect(entry.content).toBe(source.content);
    });

    expect(markdown).not.toContain("pinned");
    expect(markdown).not.toContain("置顶");
  });

  test("R3 apply preserves pinned and other non-text fields", () => {
    const document = notesFixture();
    const project = projectOf(document);
    const context = { projectId: "project-1" };

    const { doc } = parseNotesDocument(serializeNotesDocument(project));
    doc.notes[0].title = "雾的规则（修订）";
    doc.notes[0].category = "设定";
    doc.notes[0].content = "修订后的正文。";

    const beforePinned = project.notes[0].pinned;
    const beforeUpdatedAt = project.notes[0].updatedAt;

    notesTarget.apply(document, context, doc);

    const updated = noteById(project.notes, "note-1");
    expect(updated?.title).toBe("雾的规则（修订）");
    expect(updated?.category).toBe("设定");
    expect(updated?.content).toBe("修订后的正文。");
    expect(updated?.pinned).toBe(beforePinned);
    expect(updated?.updatedAt).toBe(beforeUpdatedAt);

    expect(noteById(project.notes, "note-2")?.pinned).toBe(false);
    expect(noteById(project.notes, "note-2")?.updatedAt).toBe("2026-06-08T16:30:00.000Z");
  });

  test("R5 apply reconciles deletions and additions from markdown sections", () => {
    const document = notesFixture();
    const context = { projectId: "project-1" };

    const markdown = `# 笔记

## 新增笔记

分类: 灵感

这是新建笔记的正文。

## 中点需要一个不可逆证据 <!--note:note-2-->

分类: 待解决

沉船坐标不能只是又一条线索。
`;

    const { doc, issues } = parseNotesDocument(markdown);
    expect(issues).toEqual([]);

    notesTarget.apply(document, context, doc);

    const project = projectOf(document);
    expect(project.notes).toHaveLength(2);
    expect(noteById(project.notes, "note-1")).toBeUndefined();
    expect(noteById(project.notes, "note-3")).toBeUndefined();

    const kept = noteById(project.notes, "note-2");
    expect(kept?.title).toBe("中点需要一个不可逆证据");

    const created = project.notes.find((note) => note.title === "新增笔记");
    expect(created).toBeDefined();
    expect(created?.category).toBe("灵感");
    expect(created?.content).toBe("这是新建笔记的正文。");
    expect(created?.pinned).toBe(false);
  });

  test("R5 apply adds note without marker as new entry", () => {
    const document = notesFixture();
    const context = { projectId: "project-1" };
    const markdown = `# 笔记

## 全新笔记

分类: 灵感

无 marker 也能新增。
`;

    const { doc, issues } = parseNotesDocument(markdown);
    expect(issues).toEqual([]);

    notesTarget.apply(document, context, doc);

    const project = projectOf(document);
    expect(project.notes).toHaveLength(1);
    const created = project.notes.find((note) => note.title === "全新笔记");
    expect(created).toBeDefined();
    expect(created?.id).toMatch(/^note-/);
    expect(created?.category).toBe("灵感");
    expect(created?.content).toBe("无 marker 也能新增。");
  });

  test("R10 parse returns line-numbered issues for invalid documents without throwing", () => {
    const invalid = `# 错误标题

## 无标记笔记

分类: 测试

正文

## 有标记但缺分类 <!--note:note-x-->

直接写正文
`;

    expect(() => parseNotesDocument(invalid)).not.toThrow();

    const { doc, issues } = parseNotesDocument(invalid);

    expect(doc.notes.length).toBeGreaterThan(0);
    expect(issues.length).toBeGreaterThan(0);
    issues.forEach((issue) => {
      expect(typeof issue.line).toBe("number");
      expect(issue.line).toBeGreaterThan(0);
      expect(typeof issue.message).toBe("string");
      expect(issue.message.length).toBeGreaterThan(0);
    });

    expect(issues.some((issue) => issue.line === 1 && issue.message.includes("笔记"))).toBe(true);
    expect(issues.some((issue) => issue.line === 11 && issue.message.includes("分类"))).toBe(true);
  });
});
