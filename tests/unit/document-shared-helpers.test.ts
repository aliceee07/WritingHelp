import { describe, expect, test } from "vitest";
import { escapeDocumentText, unescapeDocumentText } from "../../src/application/document/document-text";
import { lineText, listOrFallback, markdownText } from "../../src/application/document/export-text";
import {
  actLabel,
  clampEmotion,
  formatJoinedNames,
  orderedLinearBlockIds,
  resolveCharacterNames,
  sortedLinearPlacements
} from "../../src/application/document/narrative-helpers";
import type { LinearPlacement, Project } from "../../src/domain/types";

describe("document-text R9", () => {
  test("escapeDocumentText and unescapeDocumentText round-trip newlines and markers", () => {
    const raw = "line1\nline2<!--note:1-->";
    const escaped = escapeDocumentText(raw);
    expect(escaped).toContain("\\n");
    expect(escaped).toContain("<\\!--");
    expect(unescapeDocumentText(escaped)).toBe(raw);
  });
});

describe("export-text R9", () => {
  test("markdownText escapes markdown special characters", () => {
    expect(markdownText("*bold*")).toBe("\\*bold\\*");
    expect(markdownText("  spaced  ")).toBe("spaced");
  });

  test("lineText and listOrFallback apply fallbacks", () => {
    expect(lineText("")).toBe("未填写");
    expect(lineText("ok")).toBe("ok");
    expect(listOrFallback([])).toBe("无");
    expect(listOrFallback(["甲", "乙"])).toBe("甲、乙");
  });
});

describe("narrative-helpers R9", () => {
  test("sortedLinearPlacements and orderedLinearBlockIds preserve order field", () => {
    const placements: LinearPlacement[] = [
      { id: "p2", blockId: "b2", act: 0, order: 1 },
      { id: "p1", blockId: "b1", act: 0, order: 0 }
    ];
    expect(orderedLinearBlockIds(placements)).toEqual(["b1", "b2"]);
    expect(sortedLinearPlacements(placements).map((p) => p.id)).toEqual(["p1", "p2"]);
  });

  test("resolveCharacterNames and formatJoinedNames resolve project characters", () => {
    const project = {
      characters: [{ id: "c1", name: "林砚" }]
    } as Project;
    expect(resolveCharacterNames(project, ["c1", "missing"])).toEqual(["林砚"]);
    expect(formatJoinedNames(["林砚"])).toBe("林砚");
    expect(formatJoinedNames([])).toBe("无");
  });

  test("clampEmotion and actLabel stay within expected bounds", () => {
    expect(clampEmotion(99)).toBe(5);
    expect(clampEmotion(-99)).toBe(-5);
    expect(actLabel(0)).toBe("第一幕");
    expect(actLabel(8)).toBe("第 9 幕");
  });
});
