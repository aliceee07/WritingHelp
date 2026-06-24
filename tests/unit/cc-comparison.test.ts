import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { validateWorkspaceDocument } from "../../src/domain/invariants";
import { migrateWorkspaceDocument } from "../../src/persistence/migrations";

const fixturePath = resolve(process.cwd(), "comparison", "CC-ActCanvas-三个方向初稿.json");

describe("CC comparison fixture", () => {
  test("imports three valid, independently structured game projects", () => {
    const input = JSON.parse(readFileSync(fixturePath, "utf8"));
    const document = migrateWorkspaceDocument(input, "2026-06-24T00:00:00.000Z");
    expect(validateWorkspaceDocument(document)).toEqual({ valid: true, issues: [] });
    expect(document.gameProjects.map((project) => project.name)).toEqual([
      "《CC》奇变佣兵团",
      "《CC》骑士童话",
      "《CC》权谋与代价"
    ]);
    document.gameProjects.forEach((project) => {
      expect(project.game.world.maps[0].points.length).toBeGreaterThan(0);
      expect(project.storyBlocks.length).toBeGreaterThan(0);
      expect(project.notes.some((note) => note.title === "原始设定全文")).toBe(true);
    });
  });
});
