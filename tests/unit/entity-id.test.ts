import { describe, expect, test } from "vitest";
import {
  assertSecureEntityId,
  containsDangerousIdCharacters,
  generateEntityId,
  isLegacyReadableEntityId,
  isSecureEntityId,
  validateEntityId
} from "../../src/domain/identity";

describe("entity id rules", () => {
  test("accepts legacy readable ids with historical prefixes", () => {
    expect(isLegacyReadableEntityId("block-1")).toBe(true);
    expect(isLegacyReadableEntityId("canvas-migrated-project-1")).toBe(true);
    expect(validateEntityId("placement-legacy", "id", "legacy-read").valid).toBe(true);
  });

  test("rejects malicious external ids", () => {
    const malicious = ['quote"id', "angle<bracket>", " white ", "path/segment", "a\\b"];
    for (const id of malicious) {
      expect(isSecureEntityId(id)).toBe(false);
      expect(validateEntityId(id, "id", "strict").valid).toBe(false);
      expect(() => assertSecureEntityId(id)).toThrow();
    }
  });

  test("generateEntityId produces secure ids", () => {
    const id = generateEntityId("block");
    expect(isSecureEntityId(id)).toBe(true);
    expect(containsDangerousIdCharacters(id)).toBe(false);
  });
});
