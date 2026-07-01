import { describe, expect, test } from "vitest";
import {
  buildDocumentApplyContext,
  validateApplyDocumentCommand
} from "../../src/application/document/document-target-map";

describe("document target map", () => {
  test("validates required context per target", () => {
    expect(
      validateApplyDocumentCommand({
        target: "linear-canvas",
        projectId: "project-1",
        canvasId: "canvas-1",
        doc: { acts: [], blocks: [] }
      })
    ).toBe(true);

    expect(
      validateApplyDocumentCommand({
        target: "characters",
        projectId: "project-1",
        projectKind: "story",
        doc: { characters: [] }
      })
    ).toBe(true);

    expect(
      validateApplyDocumentCommand({
        target: "characters",
        projectId: "project-1",
        doc: { characters: [] }
      })
    ).toBe(false);
  });

  test("builds typed apply context", () => {
    expect(
      buildDocumentApplyContext({
        type: "apply-document",
        target: "map",
        projectId: "game-1",
        mapId: "map-1",
        doc: { mapName: "World", points: [] }
      })
    ).toEqual({
      projectId: "game-1",
      mapId: "map-1"
    });
  });
});
