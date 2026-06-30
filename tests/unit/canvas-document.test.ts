import { describe, expect, test } from "vitest";
import {
  parseLinearCanvasDocument,
  serializeLinearCanvasDocument
} from "../../src/application/canvas-document";
import {
  parseBranchCanvasDocument,
  serializeBranchCanvasDocument,
  allocateNodeRefKeys
} from "../../src/application/document/targets/branch-canvas";
import { previewDocumentDeletions } from "../../src/application/document/deletion-preview";
import { executeWorkspaceCommand } from "../../src/application/commands/workspace";
import type { BranchCanvas, LinearCanvas, Project, WorkspaceDocument } from "../../src/domain/types";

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
    expect(doc.projectName).toBe("无声之城");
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

function gameLinearFixture(): WorkspaceDocument {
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
        logline: "玩家在潮汐城市中调查一场被改写的战争。",
        storyBlocks: [
          {
            id: "g-block-1",
            title: "抵达雾港",
            summary: "主角在封港前进入城市。",
            characters: ["g-char-1"],
            emotion: 1,
            theory: "开场画面",
            notes: "注意雾的颜色。"
          },
          {
            id: "g-block-2",
            title: "灯塔失联",
            summary: "旧灯塔失去信号。",
            characters: ["g-char-1"],
            emotion: -2,
            theory: "催化事件",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "g-linear-1",
            name: "主线",
            type: "linear",
            acts: [
              { title: "序章", subtitle: "入港", description: "建立世界", color: "#111111", capacity: 4 },
              { title: "调查", subtitle: "", description: "", color: "#222222", capacity: 4 }
            ],
            placements: [
              { id: "g-placement-1", blockId: "g-block-1", act: 0, order: 0 },
              { id: "g-placement-2", blockId: "g-block-2", act: 1, order: 1 }
            ],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "g-linear-1",
        characters: [
          {
            id: "g-char-1",
            name: "林潮",
            short: "林",
            color: "#336699",
            role: "调查员",
            goal: "",
            conflict: "",
            arc: ""
          }
        ],
        notes: [],
        game: {
          world: {
            overview: "",
            history: { summary: "", eras: [] },
            maps: []
          },
          activeMapId: null
        },
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ]
  };
}

function gameProjectOf(document: WorkspaceDocument) {
  return document.gameProjects[0];
}

function gameLinearOf(document: WorkspaceDocument): LinearCanvas {
  const canvas = document.gameProjects[0].canvases[0];
  if (canvas.type !== "linear") throw new Error("expected linear canvas");
  return canvas;
}

describe("game linear canvas document", () => {
  test("serialize parse round trip for GameProject linear canvas", () => {
    const document = gameLinearFixture();
    const project = gameProjectOf(document);
    const canvas = gameLinearOf(document);
    const markdown = serializeLinearCanvasDocument(project, canvas);
    const { doc, issues } = parseLinearCanvasDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.logline).toBe("玩家在潮汐城市中调查一场被改写的战争。");
    expect(doc.blocks).toHaveLength(2);
    expect(doc.blocks[0]).toMatchObject({
      id: "g-block-1",
      title: "抵达雾港",
      characterNames: ["林潮"],
      theory: "开场画面"
    });
  });

  test("apply-document updates blocks and reorders placements in game project", () => {
    const document = gameLinearFixture();
    const project = gameProjectOf(document);
    const canvas = gameLinearOf(document);
    const markdown = serializeLinearCanvasDocument(project, canvas).replace(
      "抵达雾港",
      "改写后的抵达"
    );
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);

    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "linear-canvas",
      projectId: "game-1",
      canvasId: "g-linear-1",
      projectKind: "game",
      doc
    });
    const block = gameProjectOf(result).storyBlocks.find((entry) => entry.id === "g-block-1");
    expect(block?.title).toBe("改写后的抵达");
  });

  test("creates a new block and preserves unknown character names via characterDisplay", () => {
    const document = gameLinearFixture();
    const project = gameProjectOf(document);
    const canvas = gameLinearOf(document);
    const markdown = serializeLinearCanvasDocument(project, canvas).replace(
      "### 灯塔失联 <!--block:g-block-2-->",
      `### 新段落

临时梗概。

结构节拍: 嵌入
出场角色: 未知向导
情绪: 0

### 灯塔失联 <!--block:g-block-2-->`
    );
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);
    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "linear-canvas",
      projectId: "game-1",
      canvasId: "g-linear-1",
      projectKind: "game",
      doc
    });
    const nextProject = gameProjectOf(result);
    const created = nextProject.storyBlocks.find((block) => block.title === "新段落");
    expect(created).toBeTruthy();
    expect(created?.characterDisplay).toBe("未知向导");
    expect(created?.characters).toEqual([]);
    expect(gameLinearOf(result).placements.some((placement) => placement.blockId === created?.id)).toBe(
      true
    );
  });

  test("removing a block from markdown detaches placement but keeps story block in library", () => {
    const document = gameLinearFixture();
    const project = gameProjectOf(document);
    const canvas = gameLinearOf(document);
    const lines = serializeLinearCanvasDocument(project, canvas).split("\n");
    const start = lines.findIndex((line) => line.includes("<!--block:g-block-1-->"));
    const end = lines.findIndex((line) => line.includes("<!--block:g-block-2-->"));
    lines.splice(start, end - start);
    const { doc, issues } = parseLinearCanvasDocument(lines.join("\n"));
    expect(issues).toEqual([]);
    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "linear-canvas",
      projectId: "game-1",
      canvasId: "g-linear-1",
      projectKind: "game",
      doc
    });
    expect(gameProjectOf(result).storyBlocks.some((block) => block.id === "g-block-1")).toBe(true);
    expect(gameLinearOf(result).placements.some((placement) => placement.blockId === "g-block-1")).toBe(
      false
    );
  });

  test("invalid markdown returns issues without mutating game project data", () => {
    const document = gameLinearFixture();
    const before = structuredClone(document);
    const { issues } = parseLinearCanvasDocument("随手记\n没有标题");
    expect(issues.length).toBeGreaterThan(0);
    expect(document).toEqual(before);
  });

  test("story and game project ids do not cross-apply", () => {
    const storyDoc = richFixture();
    const gameDoc = gameLinearFixture();
    expect(() =>
      executeWorkspaceCommand(gameDoc, {
        type: "apply-document",
        target: "linear-canvas",
        projectId: "game-1",
        canvasId: "linear-1",
        projectKind: "game",
        doc: { acts: [], blocks: [] }
      })
    ).toThrow(/画布 linear-1 不存在/);
    expect(() =>
      executeWorkspaceCommand(storyDoc, {
        type: "apply-document",
        target: "linear-canvas",
        projectId: "project-1",
        canvasId: "g-linear-1",
        projectKind: "story",
        doc: { acts: [], blocks: [] }
      })
    ).toThrow(/画布 g-linear-1 不存在/);
  });
});

function branchRichFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-branch",
    projects: [
      {
        id: "project-branch",
        name: "分支试炼",
        logline: "两条路线通向不同结局。",
        storyBlocks: [
          {
            id: "b-block-1",
            title: "起点",
            summary: "故事从这里开始。",
            characters: ["b-char-1"],
            emotion: 0,
            theory: "开场",
            notes: ""
          },
          {
            id: "b-block-2",
            title: "抉择",
            summary: "必须做出选择。",
            characters: ["b-char-1"],
            emotion: 2,
            theory: "催化",
            notes: ""
          },
          {
            id: "b-block-3",
            title: "结局A",
            summary: "保守路线。",
            characters: [],
            emotion: -1,
            theory: "结局",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "branch-main",
            name: "主分支",
            type: "branch",
            acts: [
              { title: "开端", subtitle: "", description: "", color: "#111111", capacity: 4 },
              { title: "终局", subtitle: "", description: "", color: "#222222", capacity: 4 }
            ],
            nodes: [
              { id: "b-node-1", blockId: "b-block-1", kind: "story", lane: 0, step: 0, act: 0 },
              { id: "b-node-2", blockId: "b-block-2", kind: "choice", lane: 0, step: 1, act: 0 },
              { id: "b-node-3", blockId: "b-block-3", kind: "ending", lane: 0, step: 2, act: 1 }
            ],
            edges: [
              { id: "b-edge-1", from: "b-node-1", to: "b-node-2", label: "" },
              { id: "b-edge-2", from: "b-node-2", to: "b-node-3", label: "保守" }
            ],
            actBreaks: [2],
            routeSelections: { "b-node-2": "b-edge-2" },
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "branch-main",
        characters: [
          {
            id: "b-char-1",
            name: "旅人",
            short: "旅",
            color: "#000000",
            role: "主角",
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

function branchProjectOf(document: WorkspaceDocument): Project {
  return document.projects[0];
}

function branchOf(document: WorkspaceDocument): BranchCanvas {
  const canvas = document.projects[0].canvases[0];
  if (canvas.type !== "branch") throw new Error("expected branch canvas");
  return canvas;
}

function applyBranchMarkdown(document: WorkspaceDocument, markdown: string, projectKind: "story" | "game" = "story") {
  const project = projectKind === "game" ? document.gameProjects[0] : document.projects[0];
  const canvas = project.canvases[0];
  const { doc, issues } = parseBranchCanvasDocument(markdown);
  expect(issues).toEqual([]);
  return executeWorkspaceCommand(document, {
    type: "apply-document",
    target: "branch-canvas",
    projectId: project.id,
    canvasId: canvas.id,
    projectKind,
    doc
  });
}

describe("branch canvas document", () => {
  test("serialize then parse keeps branch graph fields intact", () => {
    const document = branchRichFixture();
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const markdown = serializeBranchCanvasDocument(project, canvas);
    const { doc, issues } = parseBranchCanvasDocument(markdown);

    expect(issues).toEqual([]);
    expect(doc.logline).toBe("两条路线通向不同结局。");
    expect(doc.projectName).toBe("分支试炼");
    expect(doc.nodes).toHaveLength(3);
    expect(doc.edges).toHaveLength(2);
    expect(doc.actBreaks).toEqual([2]);
    expect(doc.routeSelections).toEqual([
      { nodeRef: expect.stringMatching(/^@/), edgeRef: "b-edge-2", sourceLine: expect.any(Number) }
    ]);
    expect(doc.nodes[1]).toMatchObject({ id: "b-node-2", kind: "choice" });
    expect(doc.nodes[1].block.title).toBe("抉择");
  });

  test("apply-document updates block content and edge labels", () => {
    const document = branchRichFixture();
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const markdown = serializeBranchCanvasDocument(project, canvas)
      .replace("[标签: 保守]", "[标签: 改写标签]")
      .replace("必须做出选择。", "更新后的抉择梗概。");
    const result = applyBranchMarkdown(document, markdown);
    const block = branchProjectOf(result).storyBlocks.find((entry) => entry.id === "b-block-2");
    const edge = branchOf(result).edges.find((entry) => entry.id === "b-edge-2");
    expect(block?.summary).toBe("更新后的抉择梗概。");
    expect(edge?.label).toBe("改写标签");
  });

  test("re-serialize after round trip is stable", () => {
    const document = branchRichFixture();
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const md1 = serializeBranchCanvasDocument(project, canvas);
    const result = applyBranchMarkdown(document, md1);
    const md2 = serializeBranchCanvasDocument(branchProjectOf(result), branchOf(result));
    expect(md2).toBe(md1);
  });

  test("removing a node from document drops canvas node but keeps story block", () => {
    const document = branchRichFixture();
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const markdown = serializeBranchCanvasDocument(project, canvas);
    const trimmed = markdown
      .replace(/### @[^\n]+\s*<!--node:b-node-3-->[\s\S]*?(?=## 连线)/, "")
      .replace(/- @[^\n]+ -> @[^\n]+ <!--edge:b-edge-2-->\n?/, "")
      .replace(/^- @[^\n]+: b-edge-2\n/m, "");
    const preview = previewDocumentDeletions(
      "branch-canvas",
      document,
      { projectId: "project-branch", canvasId: "branch-main", projectKind: "story" },
      parseBranchCanvasDocument(trimmed).doc
    );
    expect(preview.nodeIds).toEqual(["b-node-3"]);
    expect(preview.edgeIds).toEqual(["b-edge-2"]);

    const result = applyBranchMarkdown(document, trimmed);
    expect(branchOf(result).nodes.map((node) => node.id)).toEqual(["b-node-1", "b-node-2"]);
    expect(branchProjectOf(result).storyBlocks.some((block) => block.id === "b-block-3")).toBe(true);
  });

  test("rejects cycles, self loops, duplicate refs and unknown targets", () => {
    const document = branchRichFixture();
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    let markdown = serializeBranchCanvasDocument(project, canvas);
    markdown += "\n- @missing -> @b-node-1 <!--edge:bad-edge-->\n";
    expect(parseBranchCanvasDocument(markdown).issues.length).toBeGreaterThan(0);

    markdown = serializeBranchCanvasDocument(project, canvas).replace(
      "- @",
      "- @b-node-2 -> @b-node-2 [标签: 自连] <!--edge:self-->\n- @"
    );
    expect(parseBranchCanvasDocument(markdown).issues.length).toBeGreaterThan(0);

    markdown = serializeBranchCanvasDocument(project, canvas);
    const cycleMd = `${markdown.trim()}\n- @b-node-3 -> @b-node-1 <!--edge:cycle-edge-->\n`;
    expect(parseBranchCanvasDocument(cycleMd).issues.length).toBeGreaterThan(0);
  });

  test("GameProject branch canvas round trip stays in gameProjects", () => {
    const document = branchRichFixture();
    const gameProject = {
      ...branchProjectOf(document),
      id: "game-branch-1",
      canvases: branchProjectOf(document).canvases.map((canvas) => ({
        ...canvas,
        id: "g-branch-1"
      })),
      activeCanvasId: "g-branch-1",
      game: {
        world: { overview: "", history: { summary: "", eras: [] }, maps: [] },
        activeMapId: null
      }
    };
    const gameDoc: WorkspaceDocument = {
      ...document,
      activeProjectId: null,
      projects: [],
      activeGameProjectId: "game-branch-1",
      gameProjects: [gameProject]
    };
    const markdown = serializeBranchCanvasDocument(gameProject, gameProject.canvases[0] as BranchCanvas);
    const result = applyBranchMarkdown(gameDoc, markdown.replace("起点", "游戏起点"), "game");
    expect(result.gameProjects[0].storyBlocks.find((block) => block.id === "b-block-1")?.title).toBe(
      "游戏起点"
    );
    expect(result.projects).toHaveLength(0);
  });
});

function branchMarkdownWithLineEdit(
  edit: (lines: string[]) => void
): { markdown: string; lineOf: (predicate: (line: string) => boolean) => number } {
  const document = branchRichFixture();
  const lines = serializeBranchCanvasDocument(branchProjectOf(document), branchOf(document)).split("\n");
  edit(lines);
  return {
    markdown: lines.join("\n"),
    lineOf: (predicate) => {
      const index = lines.findIndex(predicate);
      if (index < 0) throw new Error("line not found");
      return index + 1;
    }
  };
}

describe("branch canvas document validation", () => {
  test("rejects invalid node fields with accurate line numbers", () => {
    const missingColon = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("类型: choice"));
      lines[index] = "类型 choice";
    });
    const missingColonIssues = parseBranchCanvasDocument(missingColon.markdown).issues;
    expect(missingColonIssues).toContainEqual({
      message: "「类型」缺少冒号",
      line: missingColon.lineOf((line) => line === "类型 choice")
    });

    const unknownKind = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("类型: choice"));
      lines[index] = "类型: unknown";
    });
    const unknownKindLine = unknownKind.lineOf((line) => line === "类型: unknown");
    expect(parseBranchCanvasDocument(unknownKind.markdown).issues).toContainEqual({
      message: expect.stringContaining("类型无效"),
      line: unknownKindLine
    });

    const badLane = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("泳道:"));
      lines[index] = "泳道: x";
    });
    expect(parseBranchCanvasDocument(badLane.markdown).issues).toContainEqual({
      message: "「泳道」必须是非负整数",
      line: badLane.lineOf((line) => line === "泳道: x")
    });

    const badStep = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("步进:"));
      lines[index] = "步进: -1";
    });
    expect(parseBranchCanvasDocument(badStep.markdown).issues).toContainEqual({
      message: "「步进」必须是非负整数",
      line: badStep.lineOf((line) => line === "步进: -1")
    });

    const badAct = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("幕:"));
      lines[index] = "幕: abc";
    });
    expect(parseBranchCanvasDocument(badAct.markdown).issues).toContainEqual({
      message: "「幕」必须是非负整数",
      line: badAct.lineOf((line) => line === "幕: abc")
    });

    const unknownLine = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("类型: choice"));
      lines.splice(index + 1, 0, "这不是合法字段");
    });
    expect(parseBranchCanvasDocument(unknownLine.markdown).issues).toContainEqual({
      message: "无法识别的结构行：这不是合法字段",
      line: unknownLine.lineOf((line) => line === "这不是合法字段")
    });
  });

  test("rejects invalid act break values with accurate line numbers", () => {
    const badBreaks = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("## 幕分割线"));
      lines[index + 1] = "1, x";
    });
    expect(parseBranchCanvasDocument(badBreaks.markdown).issues).toContainEqual({
      message: "幕分割线包含无效值「x」",
      line: badBreaks.lineOf((line) => line === "1, x")
    });
  });

  test("parse issues do not mutate the source workspace document", () => {
    const document = branchRichFixture();
    const before = structuredClone(document);
    const { markdown } = branchMarkdownWithLineEdit((lines) => {
      const index = lines.findIndex((line) => line.startsWith("泳道:"));
      lines[index] = "泳道: x";
    });
    const { issues, doc } = parseBranchCanvasDocument(markdown);
    expect(issues.length).toBeGreaterThan(0);
    expect(document).toEqual(before);
    const choiceNode = doc.nodes.find((node) => node.kind === "choice");
    expect(choiceNode?.lane).toBe(0);
  });
});

function branchRefKeyFixture(nodeIds: string[]): WorkspaceDocument {
  const document = branchRichFixture();
  const canvas = branchOf(document);
  canvas.nodes = nodeIds.map((id, index) => ({
    id,
    blockId: `b-block-${index + 1}`,
    kind: index === nodeIds.length - 1 ? "ending" : index === 1 ? "choice" : "story",
    lane: 0,
    step: index,
    act: index >= 2 ? 1 : 0
  }));
  canvas.edges =
    nodeIds.length > 1
      ? nodeIds.slice(0, -1).map((id, index) => ({
          id: `edge-${index + 1}`,
          from: id,
          to: nodeIds[index + 1],
          label: index === 1 ? "保守" : ""
        }))
      : [];
  canvas.actBreaks = nodeIds.length > 2 ? [2] : [];
  canvas.routeSelections = nodeIds.length > 2 ? { [nodeIds[1]]: "edge-2" } : {};
  return document;
}

describe("branch canvas reference keys", () => {
  test("node-a, a and node-a-2 serialize to globally unique ref keys", () => {
    const document = branchRefKeyFixture(["node-a", "a", "node-a-2"]);
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const md1 = serializeBranchCanvasDocument(project, canvas);
    const { doc, issues } = parseBranchCanvasDocument(md1);
    expect(issues).toEqual([]);

    const refKeys = doc.nodes.map((node) => node.refKey);
    expect(new Set(refKeys).size).toBe(3);
    expect(refKeys).toEqual(["@a", "@a-2", "@a-2-2"]);

    const refById = new Map(doc.nodes.map((node) => [node.id, node.refKey]));
    expect(md1).toContain(`${refById.get("node-a")} -> ${refById.get("a")}`);
    expect(md1).toContain(`${refById.get("a")} -> ${refById.get("node-a-2")}`);
    expect(md1).toMatch(
      new RegExp(`- ${refById.get("a")}: edge-2`)
    );

    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "branch-canvas",
      projectId: "project-branch",
      canvasId: "branch-main",
      projectKind: "story",
      doc
    });
    const md2 = serializeBranchCanvasDocument(branchProjectOf(result), branchOf(result));
    expect(md2).toBe(md1);
  });

  test("node-a and a serialize to unique deterministic ref keys", () => {
    const document = branchRefKeyFixture(["node-a", "a", "b-node-3"]);
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const md1 = serializeBranchCanvasDocument(project, canvas);
    const { doc, issues } = parseBranchCanvasDocument(md1);
    expect(issues).toEqual([]);

    const refKeys = doc.nodes.map((node) => node.refKey);
    expect(new Set(refKeys).size).toBe(refKeys.length);
    expect(refKeys).toContain("@a");
    expect(refKeys).toContain("@a-2");

    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "branch-canvas",
      projectId: "project-branch",
      canvasId: "branch-main",
      projectKind: "story",
      doc
    });
    const md2 = serializeBranchCanvasDocument(branchProjectOf(result), branchOf(result));
    expect(md2).toBe(md1);

    const edgeLine = md1.split("\n").find((line) => line.includes("<!--edge:edge-1-->"));
    expect(edgeLine).toMatch(/@a -> @a-2|@a-2 -> @/);
    expect(md1).toMatch(/- @a(-2)?: edge-1|- @a(-2)?: edge-2/);
  });

  test("nodes with same first 12 id characters round-trip without issues", () => {
    const document = branchRefKeyFixture(["node-abc1234567890", "node-abc123456789x", "node-tail"]);
    const project = branchProjectOf(document);
    const canvas = branchOf(document);
    const md1 = serializeBranchCanvasDocument(project, canvas);
    const { doc, issues } = parseBranchCanvasDocument(md1);
    expect(issues).toEqual([]);

    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "branch-canvas",
      projectId: "project-branch",
      canvasId: "branch-main",
      projectKind: "story",
      doc
    });
    const md2 = serializeBranchCanvasDocument(branchProjectOf(result), branchOf(result));
    expect(md2).toBe(md1);
    expect(new Set(doc.nodes.map((node) => node.refKey)).size).toBe(3);
  });

  test("allocateNodeRefKeys is deterministic", () => {
    const nodes = [
      { id: "node-a", blockId: "b1", kind: "story" as const, lane: 0, step: 0, act: 0 },
      { id: "a", blockId: "b2", kind: "choice" as const, lane: 0, step: 1, act: 0 },
      { id: "node-a-2", blockId: "b3", kind: "ending" as const, lane: 0, step: 2, act: 1 }
    ];
    const first = [...allocateNodeRefKeys(nodes).entries()];
    const second = [...allocateNodeRefKeys(nodes).entries()];
    expect(first).toEqual(second);
    expect([...allocateNodeRefKeys(nodes).values()]).toEqual(["@a", "@a-2", "@a-2-2"]);
  });
});

describe("branch canvas structure issue line numbers", () => {
  function issueLine(markdown: string, messagePart: string): number {
    const { issues } = parseBranchCanvasDocument(markdown);
    const issue = issues.find((entry) => entry.message.includes(messagePart));
    if (!issue) throw new Error(`issue not found: ${messagePart}; got ${JSON.stringify(issues)}`);
    return issue.line;
  }

  function lineOf(markdown: string, predicate: (line: string) => boolean): number {
    const index = markdown.split("\n").findIndex(predicate);
    if (index < 0) throw new Error("line not found");
    return index + 1;
  }

  test("reports source lines for structural validation errors", () => {
    const document = branchRichFixture();
    const base = serializeBranchCanvasDocument(branchProjectOf(document), branchOf(document));

    const duplicateRefMarkdown = base.replace(
      "### @b-node-2 <!--node:b-node-2-->",
      "### @b-node-1 <!--node:b-node-2-->"
    );
    expect(issueLine(duplicateRefMarkdown, "引用键 @b-node-1 重复")).toBe(
      lineOf(duplicateRefMarkdown, (line) => line.includes("<!--node:b-node-2-->"))
    );

    const unknownEdgeMarkdown = base.replace(
      "## 幕分割线",
      "- @missing -> @b-node-1 <!--edge:bad-edge-->\n\n## 幕分割线"
    );
    expect(issueLine(unknownEdgeMarkdown, "来源节点 @missing 不存在")).toBe(
      lineOf(unknownEdgeMarkdown, (line) => line.includes("bad-edge"))
    );

    const selfLoopMarkdown = base.replace(
      "- @",
      "- @b-node-2 -> @b-node-2 [标签: 自连] <!--edge:self-->\n- @"
    );
    expect(issueLine(selfLoopMarkdown, "不能自连接")).toBe(
      lineOf(selfLoopMarkdown, (line) => line.includes("edge:self"))
    );

    const duplicateEdgeMarkdown = base.replace(
      "## 幕分割线",
      "- @b-node-1 -> @b-node-2 <!--edge:dup-edge-->\n\n## 幕分割线"
    );
    expect(issueLine(duplicateEdgeMarkdown, "重复连线")).toBe(
      lineOf(duplicateEdgeMarkdown, (line) => line.includes("dup-edge"))
    );

    const cycleMarkdown = base.replace(
      "## 幕分割线",
      "- @b-node-3 -> @b-node-1 <!--edge:cycle-edge-->\n\n## 幕分割线"
    );
    expect(issueLine(cycleMarkdown, "环路")).toBe(
      lineOf(cycleMarkdown, (line) => line.includes("cycle-edge"))
    );

    const badRouteMarkdown = base.replace(
      /^- @b-node-2: b-edge-2$/m,
      "- @b-node-2: missing-edge-id"
    );
    expect(issueLine(badRouteMarkdown, "路线选择无效")).toBe(
      lineOf(badRouteMarkdown, (line) => line.includes("missing-edge-id"))
    );

    const badActMarkdown = base.replace(/^幕: 1$/m, "幕: 9");
    expect(issueLine(badActMarkdown, "幕索引 9 超出范围")).toBe(
      lineOf(badActMarkdown, (line) => line === "幕: 9")
    );

    const missingTitleMarkdown = base.replace(
      /#### 结局A <!--block:b-block-3-->/,
      "####  <!--block:b-block-3-->"
    );
    expect(issueLine(missingTitleMarkdown, "缺少剧情块标题")).toBe(
      lineOf(missingTitleMarkdown, (line) => line.includes("<!--block:b-block-3-->"))
    );
  });
});

describe("canvas document project name", () => {
  test("game linear document updates project name and logline", () => {
    const document = gameLinearFixture();
    const project = gameProjectOf(document);
    const canvas = gameLinearOf(document);
    const markdown = serializeLinearCanvasDocument(project, canvas)
      .replace("# 雾港旧约", "# 潮汐之城")
      .replace(/^> .*$/m, "> 改写后的简介。");
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);
    expect(doc.projectName).toBe("潮汐之城");
    expect(doc.logline).toBe("改写后的简介。");

    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "linear-canvas",
      projectId: "game-1",
      canvasId: "g-linear-1",
      projectKind: "game",
      doc
    });
    expect(gameProjectOf(result).name).toBe("潮汐之城");
    expect(gameProjectOf(result).logline).toBe("改写后的简介。");
  });

  test("story linear document updates project name", () => {
    const document = richFixture();
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document)).replace(
      "# 无声之城",
      "# 有声之城"
    );
    const { doc, issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toEqual([]);
    const result = executeWorkspaceCommand(document, {
      type: "apply-linear-document",
      projectId: "project-1",
      canvasId: "linear-1",
      doc
    });
    expect(projectOf(result).name).toBe("有声之城");
  });

  test("game branch document updates project name", () => {
    const document = branchRichFixture();
    const gameProject = {
      ...branchProjectOf(document),
      id: "game-branch-1",
      name: "游戏分支",
      canvases: branchProjectOf(document).canvases.map((canvas) => ({
        ...canvas,
        id: "g-branch-1"
      })),
      activeCanvasId: "g-branch-1",
      game: {
        world: { overview: "", history: { summary: "", eras: [] }, maps: [] },
        activeMapId: null
      }
    };
    const gameDoc: WorkspaceDocument = {
      ...document,
      activeProjectId: null,
      projects: [],
      activeGameProjectId: "game-branch-1",
      gameProjects: [gameProject]
    };
    const markdown = serializeBranchCanvasDocument(
      gameProject,
      gameProject.canvases[0] as BranchCanvas
    ).replace("# 游戏分支", "# 新游戏分支名");
    const { doc, issues } = parseBranchCanvasDocument(markdown);
    expect(issues).toEqual([]);
    const result = executeWorkspaceCommand(gameDoc, {
      type: "apply-document",
      target: "branch-canvas",
      projectId: "game-branch-1",
      canvasId: "g-branch-1",
      projectKind: "game",
      doc
    });
    expect(result.gameProjects[0].name).toBe("新游戏分支名");
    expect(result.projects).toHaveLength(0);
  });

  test("story branch document updates project name", () => {
    const document = branchRichFixture();
    const markdown = serializeBranchCanvasDocument(branchProjectOf(document), branchOf(document)).replace(
      "# 分支试炼",
      "# 分支终章"
    );
    const { doc, issues } = parseBranchCanvasDocument(markdown);
    expect(issues).toEqual([]);
    const result = executeWorkspaceCommand(document, {
      type: "apply-document",
      target: "branch-canvas",
      projectId: "project-branch",
      canvasId: "branch-main",
      projectKind: "story",
      doc
    });
    expect(branchProjectOf(result).name).toBe("分支终章");
  });

  test("projectKind isolation keeps names on the correct side", () => {
    const sharedName = "共享名称";
    const storyDoc = richFixture();
    storyDoc.projects[0].id = "shared-id";
    storyDoc.projects[0].name = sharedName;
    storyDoc.activeProjectId = "shared-id";
    const gameDoc = gameLinearFixture();
    gameDoc.gameProjects[0].id = "shared-id";
    gameDoc.gameProjects[0].name = sharedName;
    gameDoc.activeGameProjectId = "shared-id";

    const storyMarkdown = serializeLinearCanvasDocument(
      storyDoc.projects[0],
      linearOf(storyDoc)
    ).replace(`# ${sharedName}`, "# 戏剧新名");
    const { doc: storyParsed } = parseLinearCanvasDocument(storyMarkdown);
    const storyResult = executeWorkspaceCommand(storyDoc, {
      type: "apply-linear-document",
      projectId: "shared-id",
      canvasId: "linear-1",
      doc: storyParsed
    });
    expect(storyResult.projects[0].name).toBe("戏剧新名");
    expect(gameDoc.gameProjects[0].name).toBe(sharedName);

    const gameMarkdown = serializeLinearCanvasDocument(
      gameDoc.gameProjects[0],
      gameLinearOf(gameDoc)
    ).replace(`# ${sharedName}`, "# 游戏新名");
    const { doc: gameParsed } = parseLinearCanvasDocument(gameMarkdown);
    const gameResult = executeWorkspaceCommand(gameDoc, {
      type: "apply-document",
      target: "linear-canvas",
      projectId: "shared-id",
      canvasId: "g-linear-1",
      projectKind: "game",
      doc: gameParsed
    });
    expect(gameResult.gameProjects[0].name).toBe("游戏新名");
    expect(storyResult.projects[0].name).toBe("戏剧新名");
  });

  test("empty project title is rejected with line number", () => {
    const document = richFixture();
    const markdown = serializeLinearCanvasDocument(projectOf(document), linearOf(document)).replace(
      "# 无声之城",
      "#"
    );
    const { issues } = parseLinearCanvasDocument(markdown);
    expect(issues).toContainEqual({ message: "作品标题不能为空", line: 1 });

    const branchMarkdown = serializeBranchCanvasDocument(
      branchProjectOf(branchRichFixture()),
      branchOf(branchRichFixture())
    ).replace("# 分支试炼", "#");
    expect(parseBranchCanvasDocument(branchMarkdown).issues).toContainEqual({
      message: "作品标题不能为空",
      line: 1
    });
  });
});
