import { describe, expect, test } from "vitest";
import {
  parseLinearCanvasDocument,
  serializeLinearCanvasDocument
} from "../../src/application/canvas-document";
import { executeWorkspaceCommand } from "../../src/application/commands/workspace";
import type { LinearCanvas, Project, WorkspaceDocument } from "../../src/domain/types";

function richFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "无声之城",
        logline: "一个关于沉默与回声的故事",
        storyBlocks: [
          {
            id: "block-1",
            title: "开场",
            summary: "林砚在雨夜回到老宅。",
            characters: ["character-1"],
            emotion: -2,
            theory: "开场画面",
            notes: "注意天气意象。\n用雨声暗示孤独。"
          },
          {
            id: "block-2",
            title: "转折",
            summary: "母亲的信件揭开真相。",
            characters: ["character-1", "character-2"],
            emotion: 3,
            theory: "中点",
            notes: ""
          },
          {
            id: "block-3",
            title: "高潮",
            summary: "对峙时刻。",
            characters: ["character-2"],
            emotion: 5,
            theory: "最低点",
            notes: "情绪要克制。"
          }
        ],
        canvases: [
          {
            id: "linear-1",
            name: "主线",
            type: "linear",
            acts: [
              { title: "建置", subtitle: "日常被打破", description: "引入主角与困境", color: "#111111", capacity: 4 },
              { title: "对抗", subtitle: "", description: "", color: "#222222", capacity: 4 }
            ],
            placements: [
              { id: "placement-1", blockId: "block-1", act: 0, order: 0 },
              { id: "placement-2", blockId: "block-2", act: 0, order: 1 },
              { id: "placement-3", blockId: "block-3", act: 1, order: 2 }
            ],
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
          },
          {
            id: "character-2",
            name: "母亲",
            short: "母",
            color: "#aaaaaa",
            role: "对手",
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

function linearOf(document: WorkspaceDocument): LinearCanvas {
  const canvas = document.projects[0].canvases[0];
  if (canvas.type !== "linear") throw new Error("expected linear canvas");
  return canvas;
}

function projectOf(document: WorkspaceDocument): Project {
  return document.projects[0];
}

describe("canvas document round trip", () => {
  test("serialize then parse keeps every block field intact", () => {
    const document = richFixture();
    const project = projectOf(document);
    const canvas = linearOf(document);
    const markdown = serializeLinearCanvasDocument(project, canvas);
    const { doc, issues } = parseLinearCanvasDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.logline).toBe("一个关于沉默与回声的故事");
    expect(doc.acts).toEqual([
      { index: 0, title: "建置", subtitle: "日常被打破", description: "引入主角与困境" },
      { index: 1, title: "对抗" }
    ]);
    expect(doc.blocks).toEqual([
      {
        id: "block-1",
        actIndex: 0,
        title: "开场",
        summary: "林砚在雨夜回到老宅。",
        theory: "开场画面",
        emotion: -2,
        characterNames: ["林砚"],
        notes: "注意天气意象。\n用雨声暗示孤独。"
      },
      {
        id: "block-2",
        actIndex: 0,
        title: "转折",
        summary: "母亲的信件揭开真相。",
        theory: "中点",
        emotion: 3,
        characterNames: ["林砚", "母亲"],
        notes: ""
      },
      {
        id: "block-3",
        actIndex: 1,
        title: "高潮",
        summary: "对峙时刻。",
        theory: "最低点",
        emotion: 5,
        characterNames: ["母亲"],
        notes: "情绪要克制。"
      }
    ]);
  });

  test("escapes markdown-sensitive characters losslessly", () => {
    const document = richFixture();
    const project = projectOf(document);
    project.name = "标题 *with* <!--tricky--> chars";
    project.storyBlocks[0].title = "## 不是真标题";
    project.storyBlocks[0].summary = "结构节拍: 这行不该被当成字段\n第二行";
    project.storyBlocks[0].notes = "> 引用样式的批注";
    const canvas = linearOf(document);
    const markdown = serializeLinearCanvasDocument(project, canvas);
    const { doc, issues } = parseLinearCanvasDocument(markdown);

    expect(issues).toEqual([]);
    const block = doc.blocks.find((entry) => entry.id === "block-1");
    expect(block?.title).toBe("## 不是真标题");
    expect(block?.summary).toBe("结构节拍: 这行不该被当成字段\n第二行");
    expect(block?.notes).toBe("> 引用样式的批注");
  });
});

describe("apply-linear-document reconciliation", () => {
  function apply(document: WorkspaceDocument, transform: (markdown: string) => string) {
    const project = projectOf(document);
    const canvas = linearOf(document);
    const markdown = transform(serializeLinearCanvasDocument(project, canvas));
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);
    return executeWorkspaceCommand(document, {
      type: "apply-linear-document",
      projectId: "project-1",
      canvasId: "linear-1",
      doc
    });
  }

  test("updates title, summary, emotion and characters", () => {
    const result = apply(richFixture(), (markdown) =>
      markdown
        .replace("### 开场", "### 崭新的开场")
        .replace("林砚在雨夜回到老宅。", "全新的梗概。")
        .replace("情绪: -2", "情绪: 4")
        .replace("出场角色: 林砚\n情绪: 4", "出场角色: 母亲\n情绪: 4")
    );
    const project = projectOf(result);
    const block = project.storyBlocks.find((entry) => entry.id === "block-1");
    expect(block?.title).toBe("崭新的开场");
    expect(block?.summary).toBe("全新的梗概。");
    expect(block?.emotion).toBe(4);
    expect(block?.characters).toEqual(["character-2"]);
  });

  test("reorders blocks and moves them across acts", () => {
    const document = richFixture();
    const original = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // Move block-3 (高潮) to the front of act 0 by reconstructing the markdown manually.
    const { doc } = parseLinearCanvasDocument(original);
    const [b1, b2, b3] = doc.blocks;
    doc.blocks = [
      { ...b3, actIndex: 0 },
      { ...b1, actIndex: 0 },
      { ...b2, actIndex: 1 }
    ];
    const result = executeWorkspaceCommand(document, {
      type: "apply-linear-document",
      projectId: "project-1",
      canvasId: "linear-1",
      doc
    });
    const canvas = linearOf(result);
    expect(canvas.placements.map((placement) => placement.blockId)).toEqual([
      "block-3",
      "block-1",
      "block-2"
    ]);
    expect(canvas.placements.map((placement) => placement.order)).toEqual([0, 1, 2]);
    expect(canvas.placements.map((placement) => placement.act)).toEqual([0, 0, 1]);
  });

  test("creates a new block when there is no block marker", () => {
    const result = apply(richFixture(), (markdown) =>
      markdown.replace(
        "### 高潮 <!--block:block-3-->",
        "### 新插入的块\n\n这是临时梗概。\n\n结构节拍: 嵌入\n出场角色: 林砚\n情绪: 1\n\n### 高潮 <!--block:block-3-->"
      )
    );
    const project = projectOf(result);
    expect(project.storyBlocks).toHaveLength(4);
    const created = project.storyBlocks.find((block) => block.title === "新插入的块");
    expect(created).toBeTruthy();
    expect(created?.summary).toBe("这是临时梗概。");
    expect(created?.characters).toEqual(["character-1"]);
    const canvas = linearOf(result);
    expect(canvas.placements.some((placement) => placement.blockId === created?.id)).toBe(true);
  });

  test("removing a block from the document detaches it but keeps it in the library", () => {
    const result = apply(richFixture(), (markdown) => {
      const lines = markdown.split("\n");
      const start = lines.findIndex((line) => line.includes("<!--block:block-2-->"));
      const end = lines.findIndex((line) => line.includes("<!--block:block-3-->"));
      lines.splice(start, end - start);
      return lines.join("\n");
    });
    const project = projectOf(result);
    expect(project.storyBlocks.some((block) => block.id === "block-2")).toBe(true);
    const canvas = linearOf(result);
    expect(canvas.placements.some((placement) => placement.blockId === "block-2")).toBe(false);
    expect(canvas.placements.map((placement) => placement.order)).toEqual([0, 1]);
  });

  test("invalid markdown without a title returns issues and never throws", () => {
    const { doc, issues } = parseLinearCanvasDocument("没有任何标题的随手记\n随便写点东西");
    expect(issues.length).toBeGreaterThan(0);
    expect(doc.blocks).toEqual([]);
    expect(doc.acts).toEqual([]);
  });
});
