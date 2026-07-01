import type { VaultEntityFile } from "../model/entity-types";
import { serializeVaultManifest } from "./manifest-codec";
import { serializeProjectFile } from "./project-codec";
import { serializeCharacterFile } from "./character-codec";
import { serializeSceneFile } from "./scene-codec";
import { serializeNarrativeViewFile } from "./narrative-view-codec";
import { serializeNoteFile } from "./note-codec";
import { serializeWorldOverviewFile, serializeWorldEraFile, serializeWorldEventFile } from "./world-codec";
import { serializeMapFile } from "./map-codec";
import { serializeTemplateFile } from "./template-codec";

export function serializeVaultEntityFile(
  entity: VaultEntityFile,
  lineEnding: "lf" | "crlf" = "lf"
): string {
  switch (entity.type) {
    case "vault":
      return serializeVaultManifest(entity, lineEnding);
    case "project":
      return serializeProjectFile(entity, lineEnding);
    case "character":
      return serializeCharacterFile(entity, lineEnding);
    case "scene":
      return serializeSceneFile(entity, lineEnding);
    case "narrative-view":
      return serializeNarrativeViewFile(entity, lineEnding);
    case "note":
      return serializeNoteFile(entity, lineEnding);
    case "world-overview":
      return serializeWorldOverviewFile(entity, lineEnding);
    case "world-era":
      return serializeWorldEraFile(entity, lineEnding);
    case "world-event":
      return serializeWorldEventFile(entity, lineEnding);
    case "map":
      return serializeMapFile(entity, lineEnding);
    case "template":
      return serializeTemplateFile(entity, lineEnding);
    default:
      throw new Error(`无法序列化未知实体类型`);
  }
}
