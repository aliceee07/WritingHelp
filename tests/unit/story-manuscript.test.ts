import { describe, expect, test } from "vitest";
import { generateStoryManuscript } from "../../src/application/story-manuscript";
import type { BranchCanvas, LinearCanvas, Project } from "../../src/domain/types";

function projectFixture(): Project {
  return {
    id: "project-1",
    name: "测试故事",
    logline: "一个角色必须作出选择。",
    storyBlocks: [
      {
        id: "block-1",
        title: "开端",
        summary: "主角收到一封信。",
        characters: ["character-1"],
        emotion: 1,
        theory: "开场画面",
        notes: "保留信封特写。"
      },
      {
        id: "block-2",
        title: "选择",
        summary: "主角决定出发。",
        characters: ["character-1"],
        emotion: 2,
        theory: "进入第二幕",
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
        color: "#000000",
        role: "主角",
        goal: "找到真相",
        conflict: "害怕告别",
        arc: "学会选择"
      }
    ],
    notes: [],
    createdAt: "2026-06-11T00:00:00.000Z",
    updatedAt: "2026-06-11T00:00:00.000Z"
  };
}

const acts = [
  { title: "建置", subtitle: "日常世界", description: "建立人物。", color: "#000", capacity: 4 },
  { title: "对抗", subtitle: "进入未知", description: "提高阻力。", color: "#111", capacity: 4 }
];

describe("generateStoryManuscript", () => {
  test("exports a linear canvas by act with character introductions", () => {
    const project = projectFixture();
    const canvas: LinearCanvas = {
      id: "linear-1",
      name: "线性稿",
      type: "linear",
      acts,
      placements: [
        { id: "placement-1", blockId: "block-1", act: 0, order: 0 },
        { id: "placement-2", blockId: "block-2", act: 1, order: 1 }
      ],
      createdAt: "2026-06-11T00:00:00.000Z",
      updatedAt: "2026-06-11T00:00:00.000Z"
    };

    const manuscript = generateStoryManuscript(project, canvas);
    expect(manuscript).toContain("# 测试故事");
    expect(manuscript).toContain("## 角色介绍");
    expect(manuscript).toContain("- 外在目标：找到真相");
    expect(manuscript).toContain("## 第一幕 · 建置");
    expect(manuscript).toContain("## 第二幕 · 对抗");
    expect(manuscript).toContain("### 1. 开端");
  });

  test("exports only the selected branch path and records the choice label", () => {
    const project = projectFixture();
    project.storyBlocks.push({
      id: "block-3",
      title: "另一条路",
      summary: "未选择的路线。",
      characters: [],
      emotion: -1,
      theory: "坏人逼近",
      notes: ""
    });
    const canvas: BranchCanvas = {
      id: "branch-1",
      name: "分支稿",
      type: "branch",
      acts,
      nodes: [
        { id: "node-1", blockId: "block-1", kind: "choice", lane: 0, step: 0, act: 0 },
        { id: "node-2", blockId: "block-2", kind: "story", lane: 0, step: 1, act: 1 },
        { id: "node-3", blockId: "block-3", kind: "story", lane: 1, step: 1, act: 1 }
      ],
      edges: [
        { id: "edge-a", from: "node-1", to: "node-2", label: "追查真相" },
        { id: "edge-b", from: "node-1", to: "node-3", label: "直接离开" }
      ],
      actBreaks: [1],
      routeSelections: { "node-1": "edge-a" },
      createdAt: "2026-06-11T00:00:00.000Z",
      updatedAt: "2026-06-11T00:00:00.000Z"
    };

    const manuscript = generateStoryManuscript(project, canvas);
    expect(manuscript).toContain("- 导出范围：当前体验路径");
    expect(manuscript).toContain("### 1. 选择");
    expect(manuscript).toContain("- 前置选择：追查真相");
    expect(manuscript).not.toContain("另一条路");
  });
});
