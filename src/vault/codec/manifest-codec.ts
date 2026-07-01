import { generateEntityId } from "../../domain/identity";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readStringField,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, splitSections } from "./markdown-body";
import type { VaultManifestFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

export function serializeVaultManifest(entity: VaultManifestFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("vault", entity.id, {
    "project-links": entity.projectLinks.map((link) => ({
      id: link.id,
      name: link.name,
      path: link.path
    })),
    "template-links": entity.templateLinks.map((link) => ({
      id: link.id,
      name: link.name,
      path: link.path
    }))
  }, entity.extra);

  const body = buildMarkdownBody({
    title: entity.title || "ActCanvas Vault",
    sections: [
      {
        heading: "项目",
        content: entity.projectLinks.map((link) => `- [${link.name}](${link.path})`).join("\n")
      },
      ...(entity.templateLinks.length
        ? [{
            heading: "模板",
            content: entity.templateLinks.map((link) => `- [${link.name}](${link.path})`).join("\n")
          }]
        : [])
    ],
    userZone: entity.body
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseVaultManifest(content: string, path?: string): VaultParseResult<VaultManifestFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);

  if (parsed.type !== "vault") {
    return parseFailure([{ code: "wrong-type", message: `期望 vault，实际 ${parsed.type}`, location: { path } }]);
  }

  const body = splitSections(split.body);
  const projectLinks = Array.isArray(parsed.fields["project-links"])
    ? (parsed.fields["project-links"] as Array<Record<string, unknown>>).map((item) => ({
        id: readStringField(item, "id"),
        name: readStringField(item, "name"),
        path: readStringField(item, "path")
      }))
    : [];
  const templateLinks = Array.isArray(parsed.fields["template-links"])
    ? (parsed.fields["template-links"] as Array<Record<string, unknown>>).map((item) => ({
        id: readStringField(item, "id"),
        name: readStringField(item, "name"),
        path: readStringField(item, "path")
      }))
    : [];

  return parseSuccess({
    type: "vault",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectLinks,
    templateLinks,
    title: body.title,
    body: body.userZone
  });
}

export function createVaultManifest(
  partial: Omit<VaultManifestFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): VaultManifestFile {
  return {
    type: "vault",
    schema: 1,
    extra: partial.extra ?? {},
    id: partial.id || generateEntityId("vault"),
    projectLinks: partial.projectLinks,
    templateLinks: partial.templateLinks,
    title: partial.title,
    body: partial.body
  };
}
