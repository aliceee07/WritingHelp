import { VAULT_TYPE_KEY, readVaultSchemaVersion, UnsupportedVaultSchemaError } from "../model/vault-schema";
import type { VaultEntityFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure } from "../model/parse-result";
import { splitMarkdownFile } from "./frontmatter";
import { parseVaultManifest } from "./manifest-codec";
import { parseProjectFile } from "./project-codec";
import { parseCharacterFile } from "./character-codec";
import { parseSceneFile } from "./scene-codec";
import { parseNarrativeViewFile } from "./narrative-view-codec";
import { parseNoteFile } from "./note-codec";
import { parseWorldOverviewFile, parseWorldEraFile, parseWorldEventFile } from "./world-codec";
import { parseMapFile } from "./map-codec";
import { parseTemplateFile } from "./template-codec";

export function parseVaultEntityFile(content: string, path?: string): VaultParseResult<VaultEntityFile> {
  const split = splitMarkdownFile(content);
  const schemaVersion = readVaultSchemaVersion(split.frontmatter);
  if (schemaVersion > 1) {
    return parseFailure([
      {
        code: "unsupported-vault-schema",
        message: new UnsupportedVaultSchemaError(schemaVersion, path).message
      }
    ]);
  }

  const entityType = split.frontmatter[VAULT_TYPE_KEY];
  if (typeof entityType !== "string") {
    return parseFailure([{ code: "missing-type", message: "缺少 actcanvas-type", location: { path } }]);
  }

  switch (entityType) {
    case "vault":
      return parseVaultManifest(content, path);
    case "project":
      return parseProjectFile(content, path);
    case "character":
      return parseCharacterFile(content, path);
    case "scene":
      return parseSceneFile(content, path);
    case "narrative-view":
      return parseNarrativeViewFile(content, path);
    case "note":
      return parseNoteFile(content, path);
    case "world-overview":
      return parseWorldOverviewFile(content, path);
    case "world-era":
      return parseWorldEraFile(content, path);
    case "world-event":
      return parseWorldEventFile(content, path);
    case "map":
      return parseMapFile(content, path);
    case "template":
      return parseTemplateFile(content, path);
    default:
      return parseFailure([{ code: "unknown-type", message: `未知 actcanvas-type: ${entityType}`, location: { path } }]);
  }
}
