import { describe, expect, test } from "vitest";
import { executeWorkspaceCommand } from "../../src/application/commands/workspace";
import { escapeHtmlAttribute } from "../../src/ui/dom/safe-dom";
import { validateWorkspaceDocument } from "../../src/domain/invariants";
import { migrateWorkspaceDocument } from "../../src/persistence/migrations";
import { assertMigratableSchemaVersion, UnsupportedSchemaVersionError } from "../../src/domain/schema-version";
import { linearCanvasTarget } from "../../src/application/document/targets/linear-canvas";
import { validateApplyDocumentCommand } from "../../src/application/document/document-target-map";
import type { WorkspaceDocument } from "../../src/domain/types";

function baseWorkspace(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "Test",
        logline: "",
        storyBlocks: [
          {
            id: "block-1",
            title: "Block",
            summary: "",
            characters: [],
            emotion: 0,
            theory: "未标记",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "canvas-1",
            name: "Linear",
            type: "linear",
            acts: [
              {
                title: "Act",
                subtitle: "",
                description: "",
                color: "#000000",
                capacity: 4
              }
            ],
            placements: [{ id: "placement-1", blockId: "block-1", act: 0, order: 0 }],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "canvas-1",
        characters: [],
        notes: [],
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ],
    activeGameProjectId: null,
    gameProjects: []
  };
}

describe("security boundaries", () => {
  test("schemaVersion 9 migration fails without rewriting data", () => {
    const payload = {
      schemaVersion: 9,
      revision: 1,
      activeProjectId: "project-1",
      projects: [{ id: "project-1", name: "Future" }]
    };
    expect(() => assertMigratableSchemaVersion(payload)).toThrow(UnsupportedSchemaVersionError);
    expect(() => migrateWorkspaceDocument(payload)).toThrow(UnsupportedSchemaVersionError);
    expect(payload.schemaVersion).toBe(9);
  });

  test("rejects NaN, Infinity and invalid enums during validation", () => {
    const document = baseWorkspace();
    const block = document.projects[0].storyBlocks[0];
    block.emotion = Number.NaN;
    expect(validateWorkspaceDocument(document).issues.map((issue) => issue.code)).toContain(
      "invalid-field-type"
    );

    block.emotion = Number.POSITIVE_INFINITY;
    expect(validateWorkspaceDocument(document).issues.map((issue) => issue.code)).toContain(
      "invalid-field-type"
    );

    block.emotion = 0;
    document.projects[0].canvases[0].acts[0].color = "red";
    expect(validateWorkspaceDocument(document).issues.map((issue) => issue.code)).toContain(
      "invalid-field-value"
    );
  });

  test("malicious document ids are rejected at parse time", () => {
    const markdown = `# Test
## 第一幕 <!--act:0-->
### Scene <!--block:" onclick="alert(1)-->
`;
    const { issues } = linearCanvasTarget.parse(markdown, {
      projectId: "project-1",
      canvasId: "canvas-1"
    });
    expect(issues.length).toBeGreaterThan(0);
  });

  test("malicious ids cannot break escaped html attributes", () => {
    const malicious = '"><img src=x onerror=alert(1)>';
    const escaped = escapeHtmlAttribute(malicious);
    expect(escaped).not.toContain('"');
    expect(escaped).not.toContain("<");
  });

  test("apply-document rejects target/context/doc mismatch", () => {
    expect(
      validateApplyDocumentCommand({
        target: "map",
        projectId: "project-1",
        canvasId: "canvas-1",
        doc: { mapName: "World", points: [] }
      })
    ).toBe(false);

    const workspace = baseWorkspace();
    const before = structuredClone(workspace);
    expect(() =>
      executeWorkspaceCommand(workspace, {
        type: "apply-document",
        target: "map",
        projectId: "project-1",
        canvasId: "canvas-1",
        doc: { mapName: "World", points: [] }
      } as never)
    ).toThrow();
    expect(workspace).toEqual(before);
  });

  test("legacy schema v8 workspace still validates", () => {
    expect(validateWorkspaceDocument(baseWorkspace())).toEqual({ valid: true, issues: [] });
  });
});
