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

  test("updates the project logline from the quote block", () => {
    const result = apply(richFixture(), (markdown) => markdown.replace(/^> .*$/m, "> Edited premise"));
    expect(projectOf(result).logline).toBe("Edited premise");
    expect(serializeLinearCanvasDocument(projectOf(result), linearOf(result))).toContain("> Edited premise");
  });

  test("clears the project logline when the quote block is removed", () => {
    const result = apply(richFixture(), (markdown) => markdown.replace(/^> .*\n/m, ""));
    expect(projectOf(result).logline).toBe("");
    expect(serializeLinearCanvasDocument(projectOf(result), linearOf(result)).split("\n")[1]).toBe("");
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

function applyMarkdown(document: WorkspaceDocument, markdown: string) {
  const { doc, issues } = parseLinearCanvasDocument(markdown);
  expect(issues).toEqual([]);
  return executeWorkspaceCommand(document, {
    type: "apply-linear-document",
    projectId: "project-1",
    canvasId: "linear-1",
    doc
  });
}

// Move the entire markdown section for one block (its ### header plus its field
// lines) so the block lands at a new position, mimicking a user cut/paste in the
// document editor.
function moveBlockSection(markdown: string, blockId: string, beforeBlockId: string | null): string {
  const lines = markdown.split("\n");
  const isBlockHeader = (line: string) => /^###\s+/.test(line.trim());
  const isActHeader = (line: string) => /^##\s+/.test(line.trim()) && !isBlockHeader(line);
  const headerIndex = lines.findIndex((line) => line.includes(`<!--block:${blockId}-->`));
  if (headerIndex < 0) throw new Error(`block ${blockId} not found`);
  let endIndex = headerIndex + 1;
  while (endIndex < lines.length && !isBlockHeader(lines[endIndex]) && !isActHeader(lines[endIndex])) {
    endIndex += 1;
  }
  const section = lines.splice(headerIndex, endIndex - headerIndex);
  // Trim a trailing blank line off the moved section to keep things tidy.
  while (section.length && section[section.length - 1].trim() === "") section.pop();
  section.push("");

  if (beforeBlockId === null) {
    return [...lines, ...section].join("\n");
  }
  const targetIndex = lines.findIndex((line) => line.includes(`<!--block:${beforeBlockId}-->`));
  if (targetIndex < 0) throw new Error(`target block ${beforeBlockId} not found`);
  lines.splice(targetIndex, 0, ...section);
  return lines.join("\n");
}

describe("regression: Bug A summary edits must round-trip and apply", () => {
  test("clearing a block summary applies as empty", () => {
    const document = richFixture();
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const cleared = markdown.replace("林砚在雨夜回到老宅。", "");
    const result = applyMarkdown(document, cleared);
    const block = projectOf(result).storyBlocks.find((entry) => entry.id === "block-1");
    expect(block?.summary).toBe("");
  });

  test("editing a single-line summary applies the new text", () => {
    const document = richFixture();
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const edited = markdown.replace("林砚在雨夜回到老宅。", "林砚在黎明前离开。");
    const result = applyMarkdown(document, edited);
    const block = projectOf(result).storyBlocks.find((entry) => entry.id === "block-1");
    expect(block?.summary).toBe("林砚在黎明前离开。");
  });

  test("multi-line summary survives a serialize/parse round trip", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "先让兄弟争情，\n再让兄弟反目，\n最后归于沉默。";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);
    const block = doc.blocks.find((entry) => entry.id === "block-1");
    expect(block?.summary).toBe("先让兄弟争情，\n再让兄弟反目，\n最后归于沉默。");
  });

  test("multi-line summary is serialized as natural physical lines (no literal \\n)", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "先让兄弟争情，\n再让兄弟反目，\n最后归于沉默。";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // Each sentence is on its own physical line and there is no literal backslash-n.
    expect(markdown).toContain("先让兄弟争情，\n再让兄弟反目，\n最后归于沉默。");
    expect(markdown).not.toContain("先让兄弟争情，\\n");
  });

  test("partial deletion of a natural multi-line summary applies precisely", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "先让兄弟争情，\n再让兄弟反目，\n最后归于沉默。";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // The summary now spans real physical lines; deleting the middle line is a
    // straightforward text edit (this is the editing experience users expect).
    const edited = markdown.replace("再让兄弟反目，\n", "");
    const result = applyMarkdown(document, edited);
    const block = projectOf(result).storyBlocks.find((entry) => entry.id === "block-1");
    expect(block?.summary).toBe("先让兄弟争情，\n最后归于沉默。");
  });

  test("partial in-line deletion within a multi-line summary applies precisely", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "先让兄弟争情，再让兄弟反目。\n最后归于沉默。";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // Delete part of the first sentence in place.
    const edited = markdown.replace("先让兄弟争情，再让兄弟反目。", "先让兄弟争情。");
    const result = applyMarkdown(document, edited);
    const block = projectOf(result).storyBlocks.find((entry) => entry.id === "block-1");
    expect(block?.summary).toBe("先让兄弟争情。\n最后归于沉默。");
  });

  test("multi-line summary with a structural-prefix line round-trips losslessly", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary =
      "正常的第一行\n情绪: 这行看起来像字段但其实是梗概\n# 这行看起来像标题\n> 这行看起来像引用";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);
    expect(doc.blocks.find((entry) => entry.id === "block-1")?.summary).toBe(
      "正常的第一行\n情绪: 这行看起来像字段但其实是梗概\n# 这行看起来像标题\n> 这行看起来像引用"
    );
  });

  test("internal blank lines in a summary are normalized away on round trip", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "第一段。\n\n第二段。";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const { doc } = parseLinearCanvasDocument(markdown);
    // The accepted trade-off: paragraph blank lines collapse, content lines survive.
    expect(doc.blocks.find((entry) => entry.id === "block-1")?.summary).toBe("第一段。\n第二段。");
  });

  test("summary beginning with a structural prefix round-trips and applies", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "情绪在这里是梗概的一部分，不是字段。";
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const { doc } = parseLinearCanvasDocument(markdown);
    expect(doc.blocks.find((entry) => entry.id === "block-1")?.summary).toBe(
      "情绪在这里是梗概的一部分，不是字段。"
    );
    const result = applyMarkdown(document, markdown);
    expect(projectOf(result).storyBlocks.find((entry) => entry.id === "block-1")?.summary).toBe(
      "情绪在这里是梗概的一部分，不是字段。"
    );
  });
});

// Faithful model of the app.js apply pipeline so we can exercise the exact
// sequence the UI runs without a DOM: loadActiveCanvas -> serialize -> (user edit)
// -> parse -> currentWorkspaceDocument(syncCurrentStateToDocument) -> execute
// -> applyWorkspaceDocument(loadActiveCanvas).
interface ModelBlock {
  id: string;
  blockId: string;
  placementId: string;
  act: number;
  title: string;
  summary: string;
  characters: string[];
  emotion: number;
  theory: string;
  notes: string;
  characterDisplay?: string;
}

function modelLoadStateBlocks(document: WorkspaceDocument): ModelBlock[] {
  const project = projectOf(document);
  const canvas = linearOf(document);
  return [...canvas.placements]
    .sort((a, b) => a.order - b.order)
    .map((placement) => {
      const block = project.storyBlocks.find((entry) => entry.id === placement.blockId)!;
      return {
        ...structuredClone(block),
        id: block.id,
        blockId: block.id,
        placementId: placement.id,
        act: placement.act
      } as ModelBlock;
    });
}

function modelSync(document: WorkspaceDocument, stateBlocks: ModelBlock[]) {
  const project = projectOf(document);
  stateBlocks.forEach((block) => {
    const blockId = block.blockId || block.id;
    const fields = {
      id: blockId,
      title: block.title,
      summary: block.summary,
      characters: [...(block.characters || [])],
      emotion: Number(block.emotion || 0),
      theory: block.theory || "未标记",
      notes: block.notes || ""
    };
    const existing = project.storyBlocks.find((item) => item.id === blockId);
    if (existing) Object.assign(existing, fields);
    else project.storyBlocks.push(fields as (typeof project.storyBlocks)[number]);
  });
  const canvas = linearOf(document);
  const seen = new Set<string>();
  canvas.placements = stateBlocks
    .filter((block) => {
      const blockId = block.blockId || block.id;
      if (seen.has(blockId)) return false;
      seen.add(blockId);
      return true;
    })
    .map((block, index) => ({
      id: block.placementId || `placement-model-${index}`,
      blockId: block.blockId || block.id,
      act: Number.isInteger(block.act) ? block.act : 0,
      order: index
    }));
}

function modelApply(document: WorkspaceDocument, stateBlocks: ModelBlock[], editedMarkdown: string) {
  const { doc, issues } = parseLinearCanvasDocument(editedMarkdown);
  expect(issues).toEqual([]);
  modelSync(document, stateBlocks);
  const next = executeWorkspaceCommand(document, {
    type: "apply-linear-document",
    projectId: "project-1",
    canvasId: "linear-1",
    doc
  });
  return { next, stateBlocks: modelLoadStateBlocks(next) };
}

describe("regression: full app.js flow model", () => {
  test("a summary edit survives the sync->execute->reload pipeline", () => {
    const document = richFixture();
    const stateBlocks = modelLoadStateBlocks(document);
    const md = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const edited = md.replace("林砚在雨夜回到老宅。", "林砚改写后的开场。");
    const { next, stateBlocks: after } = modelApply(document, stateBlocks, edited);
    expect(projectOf(next).storyBlocks.find((b) => b.id === "block-1")?.summary).toBe(
      "林砚改写后的开场。"
    );
    expect(after.find((b) => b.id === "block-1")?.summary).toBe("林砚改写后的开场。");
    // re-serialize (what render() writes back into the editor)
    const reSerialized = serializeLinearCanvasDocument(projectOf(next), linearOf(next));
    expect(reSerialized).toContain("林砚改写后的开场。");
  });

  test("a block reorder survives the sync->execute->reload pipeline", () => {
    const document = richFixture();
    const stateBlocks = modelLoadStateBlocks(document);
    const md = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const reordered = moveBlockSection(md, "block-2", "block-1");
    const { next, stateBlocks: after } = modelApply(document, stateBlocks, reordered);
    expect(linearOf(next).placements.slice().sort((a, b) => a.order - b.order).map((p) => p.blockId)).toEqual([
      "block-2",
      "block-1",
      "block-3"
    ]);
    expect(after.map((b) => b.blockId)).toEqual(["block-2", "block-1", "block-3"]);
    const reSerialized = serializeLinearCanvasDocument(projectOf(next), linearOf(next));
    expect(reSerialized.indexOf("<!--block:block-2-->")).toBeLessThan(
      reSerialized.indexOf("<!--block:block-1-->")
    );
  });
});

describe("regression: clearing act text fields via the document", () => {
  test("deleting the 副标题/本幕职责 lines clears them on the act", () => {
    const document = richFixture();
    const md = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const edited = md
      .replace("副标题: 日常被打破\n", "")
      .replace("本幕职责: 引入主角与困境\n", "");
    const result = applyMarkdown(document, edited);
    const act = linearOf(result).acts[0];
    expect(act.subtitle).toBe("");
    expect(act.description).toBe("");
  });
});

describe("regression: Bug B moving blocks in the document reorders the canvas", () => {
  test("moving a block earlier within the same act updates placement order", () => {
    const document = richFixture();
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // block-1 and block-2 are both in act 0; move block-2 ahead of block-1.
    const moved = moveBlockSection(markdown, "block-2", "block-1");
    const result = applyMarkdown(document, moved);
    const canvas = linearOf(result);
    const ordered = [...canvas.placements].sort((a, b) => a.order - b.order);
    expect(ordered.map((placement) => placement.blockId)).toEqual(["block-2", "block-1", "block-3"]);
    expect(ordered.map((placement) => placement.order)).toEqual([0, 1, 2]);
    expect(ordered.map((placement) => placement.act)).toEqual([0, 0, 1]);

    const reSerialized = serializeLinearCanvasDocument(projectOf(result), linearOf(result));
    expect(reSerialized.indexOf("<!--block:block-2-->")).toBeLessThan(
      reSerialized.indexOf("<!--block:block-1-->")
    );
  });

  test("re-serialize after a no-op apply is idempotent", () => {
    const document = richFixture();
    const md1 = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    const result = applyMarkdown(document, md1);
    const md2 = serializeLinearCanvasDocument(projectOf(result), linearOf(result));
    expect(md2).toBe(md1);
  });

  test("deleting a middle physical line of a natural multi-line summary applies", () => {
    const document = richFixture();
    projectOf(document).storyBlocks[0].summary = "句子一。\n句子二。\n句子三。";
    const md = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // The summary is already laid out as real physical lines, so deleting the middle
    // line is a plain text edit.
    const edited = md.replace("句子二。\n", "");
    const result = applyMarkdown(document, edited);
    const block = projectOf(result).storyBlocks.find((entry) => entry.id === "block-1");
    expect(block?.summary).toBe("句子一。\n句子三。");
  });

  test("moving a block across acts updates its act and order", () => {
    const document = richFixture();
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document));
    // Move block-3 (act 1) to the front of act 0 (before block-1).
    const moved = moveBlockSection(markdown, "block-3", "block-1");
    const result = applyMarkdown(document, moved);
    const canvas = linearOf(result);
    const ordered = [...canvas.placements].sort((a, b) => a.order - b.order);
    expect(ordered.map((placement) => placement.blockId)).toEqual(["block-3", "block-1", "block-2"]);
    expect(ordered.map((placement) => placement.order)).toEqual([0, 1, 2]);
    const block3 = ordered.find((placement) => placement.blockId === "block-3");
    expect(block3?.act).toBe(0);
  });
});
