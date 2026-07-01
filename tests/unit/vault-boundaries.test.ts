import { describe, expect, test } from "vitest";
import { VaultPath } from "../../src/vault/model/vault-path";
import { buildVaultIndex } from "../../src/vault/index/vault-index";
import { parseVaultEntityFile } from "../../src/vault/codec/parse-vault-file";
import { UnsupportedVaultSchemaError } from "../../src/vault/model/vault-schema";
import { joinMarkdownFile } from "../../src/vault/codec/frontmatter";

describe("vault security boundaries", () => {
  test("rejects path traversal, drive letters, UNC and absolute paths", () => {
    expect(() => VaultPath.fromString("../secret.md")).toThrow();
    expect(() => VaultPath.fromString("项目/../escape.md")).toThrow();
    expect(() => VaultPath.fromString("/absolute.md")).toThrow();
    expect(() => VaultPath.fromString("C:/Windows/test.md")).toThrow();
    expect(() => VaultPath.fromString("//server/share/file.md")).toThrow();
    expect(VaultPath.fromString("项目/场景/中文 路径.md").toString()).toBe("项目/场景/中文 路径.md");
  });

  test("rejects duplicate entity IDs and dangling references", () => {
    const index = buildVaultIndex({
      entries: [
        {
          entityId: "dup",
          entityType: "scene",
          path: VaultPath.fromString("项目/a/场景/1.md")
        },
        {
          entityId: "dup",
          entityType: "scene",
          path: VaultPath.fromString("项目/b/场景/2.md")
        }
      ],
      references: [{ fromId: "scene-1", toId: "missing", label: "characters" }]
    });
    expect(index.issues.some((issue) => issue.code === "duplicate-entity-id")).toBe(true);
    expect(index.issues.some((issue) => issue.code === "dangling-reference")).toBe(true);
  });

  test("rejects illegal entity IDs in frontmatter", () => {
    const content = joinMarkdownFile(
      {
        "actcanvas-type": "scene",
        "actcanvas-schema": 1,
        "actcanvas-id": 'bad"id',
        "project-id": "project-1"
      },
      "# 标题\n"
    );
    const result = parseVaultEntityFile(content, "场景/bad.md");
    expect(result.ok).toBe(false);
    expect(result.errors.some((error) => error.code === "invalid-id")).toBe(true);
  });

  test("rejects future vault schema version", () => {
    const content = joinMarkdownFile(
      {
        "actcanvas-type": "project",
        "actcanvas-schema": 99,
        "actcanvas-id": "project-1"
      },
      "# 未来\n"
    );
    const result = parseVaultEntityFile(content);
    expect(result.ok).toBe(false);
    expect(result.errors[0]?.message).toContain(new UnsupportedVaultSchemaError(99).message);
  });
});
