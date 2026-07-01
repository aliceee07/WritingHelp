import { generateEntityId } from "../../domain/identity";
import { EMOTION_MIN, EMOTION_MAX } from "../../domain/field-validation";
import {
  buildFrontmatter,
  joinMarkdownFile,
  parseFrontmatter,
  readNumberField,
  readStringField,
  readStringList,
  splitMarkdownFile
} from "./frontmatter";
import { buildMarkdownBody, getSection, splitSections } from "./markdown-body";
import type { SceneFile } from "../model/entity-types";
import type { VaultParseResult } from "../model/parse-result";
import { parseFailure, parseSuccess } from "../model/parse-result";

const MANAGED_SCENE_SECTIONS = ["场景目标", "冲突", "转折", "正文", "创作备注"] as const;

export function serializeSceneFile(entity: SceneFile, lineEnding: "lf" | "crlf" = "lf"): string {
  const frontmatter = buildFrontmatter("scene", entity.id, {
    "project-id": entity.projectId,
    characters: entity.characters,
    emotion: entity.emotion,
    ...(entity.emotionLabel ? { "emotion-label": entity.emotionLabel } : {}),
    ...(entity.characterDisplay ? { "character-display": entity.characterDisplay } : {}),
    theory: entity.theory,
    ...(entity.act !== undefined ? { act: entity.act } : {}),
    ...(entity.sequence !== undefined ? { sequence: entity.sequence } : {}),
    ...(entity.sceneNumber !== undefined ? { "scene-number": entity.sceneNumber } : {})
  }, entity.extra);

  const sections = MANAGED_SCENE_SECTIONS.map((heading) => ({
    heading,
    content: entity.sections[heading] ?? (heading === "正文" ? entity.summary : "")
  })).filter((section) => section.content.trim() || section.heading === "正文");

  const body = buildMarkdownBody({
    title: entity.title,
    sections,
    userZone: entity.userBody
  });

  return joinMarkdownFile(frontmatter, body, lineEnding);
}

export function parseSceneFile(content: string, path?: string): VaultParseResult<SceneFile> {
  const split = splitMarkdownFile(content);
  const { parsed, errors } = parseFrontmatter(split.frontmatter, path);
  if (!parsed || errors.length) return parseFailure(errors);
  if (parsed.type !== "scene") {
    return parseFailure([{ code: "wrong-type", message: `期望 scene，实际 ${parsed.type}`, location: { path } }]);
  }

  const projectId = readStringField(parsed.fields, "project-id");
  if (!projectId) {
    return parseFailure([{ code: "missing-project-id", message: "缺少 project-id", location: { path } }]);
  }

  const emotion = readNumberField(parsed.fields, "emotion") ?? 0;
  if (emotion < EMOTION_MIN || emotion > EMOTION_MAX) {
    return parseFailure([{ code: "invalid-emotion", message: `情绪值必须在 ${EMOTION_MIN} 到 ${EMOTION_MAX}`, location: { path } }]);
  }

  const body = splitSections(split.body);
  const sections: Record<string, string> = {};
  for (const heading of MANAGED_SCENE_SECTIONS) {
    const value = getSection(body.sections, heading);
    if (value) sections[heading] = value;
  }
  for (const section of body.sections) {
    if (!MANAGED_SCENE_SECTIONS.includes(section.heading as typeof MANAGED_SCENE_SECTIONS[number])) {
      sections[section.heading] = section.content;
    }
  }

  return parseSuccess({
    type: "scene",
    schema: parsed.schema,
    id: parsed.id,
    extra: { ...parsed.extra },
    projectId,
    title: body.title,
    summary: sections["正文"] ?? getSection(body.sections, "摘要") ?? "",
    characters: readStringList(parsed.fields, "characters"),
    emotion,
    emotionLabel: readStringField(parsed.fields, "emotion-label") || undefined,
    characterDisplay: readStringField(parsed.fields, "character-display") || undefined,
    theory: readStringField(parsed.fields, "theory"),
    act: readNumberField(parsed.fields, "act"),
    sequence: readNumberField(parsed.fields, "sequence"),
    sceneNumber: readNumberField(parsed.fields, "scene-number"),
    sections,
    userBody: body.userZone
  });
}

export function createSceneFile(
  partial: Omit<SceneFile, "type" | "schema" | "extra"> & { extra?: Record<string, unknown> }
): SceneFile {
  return {
    type: "scene",
    schema: 1,
    extra: partial.extra ?? {},
    ...partial,
    id: partial.id || generateEntityId("scene")
  };
}
