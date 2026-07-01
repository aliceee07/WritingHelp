import { describe, expect, test } from "vitest";
import {
  commitStoryCanvasViewToProject,
  readWorkspaceDocument,
  workspaceWithStoryCanvasView,
  type StoryCanvasViewState
} from "../../src/application/workspace/story-canvas-session";
import type { Project, WorkspaceDocument } from "../../src/domain/types";

function storyProject(): Project {
  return {
    id: "project-a",
    name: "测试作品",
    logline: "",
    storyBlocks: [
      {
        id: "block-1",
        title: "原始标题",
        summary: "原始摘要",
        characters: [],
        emotion: 0,
        theory: "未标记",
        notes: ""
      }
    ],
    canvases: [
      {
        id: "canvas-linear",
        name: "线性稿",
        type: "linear",
        acts: [
          {
            title: "第一幕",
            subtitle: "",
            description: "",
            color: "#829c37",
            capacity: 10
          }
        ],
        placements: [
          { id: "placement-1", blockId: "block-1", act: 0, order: 0 }
        ],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      }
    ],
    activeCanvasId: "canvas-linear",
    characters: [{ id: "c1", name: "甲", short: "甲", color: "#000", role: "", goal: "", conflict: "", arc: "" }],
    notes: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z"
  };
}

function workspace(revision = 3): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision,
    activeProjectId: "project-a",
    projects: [storyProject()],
    activeGameProjectId: null,
    gameProjects: [],
    activeTemplateId: null,
    templates: []
  };
}

function viewFromProject(project: Project): StoryCanvasViewState {
  const canvas = project.canvases[0];
  const block = project.storyBlocks[0];
  return {
    activeCanvasId: project.activeCanvasId,
    acts: canvas.acts,
    blocks: [
      {
        ...block,
        blockId: block.id,
        placementId: "placement-1",
        act: 0
      }
    ],
    characters: project.characters,
    notes: project.notes,
    branchNodes: [],
    branchEdges: [],
    branchActBreaks: [],
    branchRouteSelections: {}
  };
}

describe("story-canvas-session", () => {
  test("readWorkspaceDocument does not mutate source fields", () => {
    const fields = workspace(7);
    const before = structuredClone(fields);
    const snapshot = readWorkspaceDocument(fields);
    expect(snapshot.revision).toBe(7);
    expect(fields).toEqual(before);
    expect(snapshot.projects).toBe(fields.projects);
  });

  test("workspaceWithStoryCanvasView projects pending UI edits without mutating input workspace", () => {
    const source = workspace();
    const project = source.projects[0];
    const view = viewFromProject(project);
    view.blocks[0].title = "缓冲标题";
    view.characters = [];

    const projected = workspaceWithStoryCanvasView(source, view, project.id);

    expect(source.projects[0].storyBlocks[0].title).toBe("原始标题");
    expect(source.projects[0].characters).toHaveLength(1);
    expect(projected.projects[0].storyBlocks[0].title).toBe("缓冲标题");
    expect(projected.projects[0].characters).toHaveLength(0);
    expect(projected).not.toBe(source);
  });

  test("commitStoryCanvasViewToProject is the only supported write direction for story mirror", () => {
    const project = storyProject();
    const view = viewFromProject(project);
    view.blocks[0].title = "已提交标题";
    view.blocks[0].summary = "已提交摘要";

    commitStoryCanvasViewToProject(view, project);

    expect(project.storyBlocks[0].title).toBe("已提交标题");
    expect(project.canvases[0].type).toBe("linear");
    if (project.canvases[0].type === "linear") {
      expect(project.canvases[0].placements[0].blockId).toBe("block-1");
    }
  });

  test("command-applied document is not reverted by a subsequent read-only snapshot", () => {
    const source = workspace();
    const project = source.projects[0];
    const staleView = viewFromProject(project);
    staleView.blocks[0].title = "旧镜像标题";

    project.storyBlocks[0].title = "命令结果";
    const readOnly = readWorkspaceDocument(source);

    expect(readOnly.projects[0].storyBlocks[0].title).toBe("命令结果");
    expect(staleView.blocks[0].title).toBe("旧镜像标题");

    const projectedWithStale = workspaceWithStoryCanvasView(readOnly, staleView, project.id);
    expect(projectedWithStale.projects[0].storyBlocks[0].title).toBe("旧镜像标题");
    expect(readOnly.projects[0].storyBlocks[0].title).toBe("命令结果");
  });
});
