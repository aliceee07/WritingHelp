import { describe, expect, test } from "vitest";
import { mergeWorkspaceIncrementally } from "../../src/application/workspace-import";
import type { WorkspaceDocument } from "../../src/domain/types";

function documentWith(
  projects: Array<{ id: string; name: string }>,
  gameProjects: Array<{ id: string; name: string }>,
  templates: Array<{ id: string; name: string }> = []
): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 4,
    activeProjectId: projects[0]?.id || null,
    projects: projects as WorkspaceDocument["projects"],
    activeGameProjectId: gameProjects[0]?.id || null,
    gameProjects: gameProjects as WorkspaceDocument["gameProjects"],
    activeTemplateId: templates[0]?.id || null,
    templates: templates.map((template) => ({
      ...template,
      summary: "",
      content: "",
      createdAt: "2026-06-24T00:00:00.000Z",
      updatedAt: "2026-06-24T00:00:00.000Z"
    }))
  };
}

describe("mergeWorkspaceIncrementally", () => {
  test("adds game projects without replacing an existing story project", () => {
    const current = documentWith([{ id: "seed-story", name: "玉佩副本" }], []);
    const incoming = documentWith([], [
      { id: "cc-road", name: "奇变佣兵团" },
      { id: "cc-knight", name: "骑士童话" },
      { id: "cc-power", name: "权谋与代价" }
    ]);

    const result = mergeWorkspaceIncrementally(current, incoming);

    expect(result.document.projects.map((project) => project.name)).toEqual(["玉佩副本"]);
    expect(result.document.gameProjects.map((project) => project.name)).toEqual([
      "奇变佣兵团",
      "骑士童话",
      "权谋与代价"
    ]);
    expect(result.added).toEqual({ storyProjects: 0, gameProjects: 3, templates: 0 });
    expect(result.document.activeGameProjectId).toBe("cc-road");
  });

  test("skips same-ID data on a repeated import instead of overwriting it", () => {
    const current = documentWith([], [{ id: "cc-road", name: "已编辑的奇变佣兵团" }]);
    const incoming = documentWith([], [{ id: "cc-road", name: "导入文件中的旧名称" }]);

    const result = mergeWorkspaceIncrementally(current, incoming);

    expect(result.document.gameProjects).toHaveLength(1);
    expect(result.document.gameProjects[0].name).toBe("已编辑的奇变佣兵团");
    expect(result.added.gameProjects).toBe(0);
    expect(result.skipped.gameProjects).toBe(1);
  });
});
