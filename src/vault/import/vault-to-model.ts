import type {
  BranchCanvas,
  Character,
  GameProject,
  LinearCanvas,
  Note,
  Project,
  StoryBlock,
  WorkspaceDocument,
  WorkspaceTemplate,
  WorldMap
} from "../../domain/types";
import { CURRENT_WORKSPACE_SCHEMA_VERSION } from "../../domain/schema-version";
import type {
  CharacterFile,
  MapFile,
  NarrativeViewFile,
  NoteFile,
  ProjectFile,
  SceneFile,
  TemplateFile,
  VaultFileSet,
  VaultSemanticModel
} from "../model/entity-types";
import type { VaultPath } from "../model/vault-path";
import { parseVaultEntityFile } from "../codec/parse-vault-file";
import { buildVaultIndex, type VaultIndexEntry } from "../index/vault-index";
import { VAULT_TYPE_KEY } from "../model/vault-schema";
import { splitMarkdownFile } from "../codec/frontmatter";
import { partitionVaultFiles, buildKnownManagedPathsFromFileSet } from "../export/vault-merge";
import { knownManagedPathsFromEntityIndex } from "../export/vault-entity-index";

export function parseVaultFileSet(fileSet: VaultFileSet): {
  model: VaultSemanticModel;
  errors: Array<{ path: string; message: string }>;
} {
  if (fileSet.entityPathOwnershipErrors?.length) {
    return {
      model: { vaultId: "", projects: [], templates: [] },
      errors: fileSet.entityPathOwnershipErrors.map((item) => ({
        path: item.path,
        message: item.message
      }))
    };
  }
  const errors: Array<{ path: string; message: string }> = [];
  const entityPathIndex = fileSet.entityPathIndex ?? {};
  const knownManagedPaths = new Set([
    ...buildKnownManagedPathsFromFileSet(fileSet),
    ...knownManagedPathsFromEntityIndex(entityPathIndex)
  ]);
  const { managed, errors: partitionErrors } = partitionVaultFiles(fileSet.files, {
    knownManagedPaths,
    entityPathIndex
  });
  errors.push(...partitionErrors);

  const allFiles = [fileSet.manifest, ...managed];

  const parsedEntities: Array<{ path: VaultPath; entity: import("../model/entity-types").VaultEntityFile }> = [];
  for (const file of allFiles) {
    const result = parseVaultEntityFile(file.content, file.path.toString());
    if (!result.ok || !result.value) {
      errors.push({
        path: file.path.toString(),
        message: result.errors.map((item) => item.message).join("；")
      });
      continue;
    }
    parsedEntities.push({ path: file.path, entity: result.value });
  }

  const manifestEntry = parsedEntities.find((item) => item.entity.type === "vault");
  if (!manifestEntry || manifestEntry.entity.type !== "vault") {
    errors.push({ path: fileSet.manifest.path.toString(), message: "缺少 Vault 入口文件" });
    return { model: { vaultId: "", projects: [], templates: [] }, errors };
  }

  const projectsById = new Map<string, VaultSemanticModel["projects"][number]>();
  const templates: VaultSemanticModel["templates"] = [];

  for (const item of parsedEntities) {
    switch (item.entity.type) {
      case "project": {
        projectsById.set(item.entity.id, {
          file: item.entity,
          path: item.path,
          characters: [],
          scenes: [],
          narrativeViews: [],
          notes: [],
          eras: [],
          maps: []
        });
        break;
      }
      case "template":
        templates.push({ file: item.entity, path: item.path });
        break;
      default:
        break;
    }
  }

  for (const item of parsedEntities) {
    const entity = item.entity;
    if (
      entity.type === "character" ||
      entity.type === "scene" ||
      entity.type === "narrative-view" ||
      entity.type === "note" ||
      entity.type === "map"
    ) {
      const project = projectsById.get(entity.projectId);
      if (!project) {
        errors.push({ path: item.path.toString(), message: `找不到项目 ${entity.projectId}` });
        continue;
      }
      if (entity.type === "character") project.characters.push({ file: entity, path: item.path });
      if (entity.type === "scene") project.scenes.push({ file: entity, path: item.path });
      if (entity.type === "narrative-view") project.narrativeViews.push({ file: entity, path: item.path });
      if (entity.type === "note") project.notes.push({ file: entity, path: item.path });
      if (entity.type === "map") project.maps.push({ file: entity, path: item.path });
    }
    if (entity.type === "world-overview") {
      const project = projectsById.get(entity.projectId);
      if (project) project.worldOverview = { file: entity, path: item.path };
    }
  }

  for (const item of parsedEntities) {
    const entity = item.entity;
    if (entity.type !== "world-era") continue;
    const project = projectsById.get(entity.projectId);
    if (!project) {
      errors.push({ path: item.path.toString(), message: `找不到项目 ${entity.projectId}` });
      continue;
    }
    project.eras.push({ file: entity, path: item.path, events: [] });
  }

  for (const item of parsedEntities) {
    const entity = item.entity;
    if (entity.type !== "world-event") continue;
    const project = projectsById.get(entity.projectId);
    if (!project) {
      errors.push({ path: item.path.toString(), message: `找不到项目 ${entity.projectId}` });
      continue;
    }
    const era = project.eras.find((candidate) => candidate.file.id === entity.eraId);
    if (!era) {
      errors.push({ path: item.path.toString(), message: `找不到时代 ${entity.eraId}` });
      continue;
    }
    era.events.push({ file: entity, path: item.path });
  }

  const manifestExtra =
    manifestEntry.entity.type === "vault" ? manifestEntry.entity.extra : {};
  const activeProjectId = readOptionalString(manifestExtra["active-project-id"]);
  const activeGameProjectId = readOptionalString(manifestExtra["active-game-project-id"]);
  const activeTemplateId = readOptionalString(manifestExtra["active-template-id"]);

  return {
    model: {
      vaultId: manifestEntry.entity.id,
      activeProjectId,
      activeGameProjectId,
      activeTemplateId,
      projects: [...projectsById.values()],
      templates
    },
    errors
  };
}

function readOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.length ? value : null;
}

export function buildIndexFromFileSet(fileSet: VaultFileSet) {
  const entries: VaultIndexEntry[] = [];
  const references: Array<{ fromId: string; toId: string; label: string }> = [];

  for (const file of [fileSet.manifest, ...fileSet.files]) {
    const split = splitMarkdownFile(file.content);
    const type = split.frontmatter[VAULT_TYPE_KEY];
    const id = split.frontmatter["actcanvas-id"];
    if (typeof type === "string" && typeof id === "string") {
      entries.push({
        entityId: id,
        entityType: type as VaultIndexEntry["entityType"],
        path: file.path,
        version: file.version
      });
    }
    collectReferences(split.frontmatter, String(id ?? ""), references);
  }

  return buildVaultIndex({ entries, references });
}

function collectReferences(
  frontmatter: Record<string, unknown>,
  fromId: string,
  references: Array<{ fromId: string; toId: string; label: string }>
) {
  const projectId = frontmatter["project-id"];
  if (typeof projectId === "string" && fromId) {
    references.push({ fromId, toId: projectId, label: "project-id" });
  }
  const eraId = frontmatter["era-id"];
  if (typeof eraId === "string" && fromId) {
    references.push({ fromId, toId: eraId, label: "era-id" });
  }
  const characters = frontmatter.characters;
  if (Array.isArray(characters) && fromId) {
    for (const characterId of characters) {
      if (typeof characterId === "string") {
        references.push({ fromId, toId: characterId, label: "characters" });
      }
    }
  }
}

export function semanticModelToWorkspaceDocument(model: VaultSemanticModel): WorkspaceDocument {
  const projects: Project[] = [];
  const gameProjects: GameProject[] = [];
  const templates: WorkspaceTemplate[] = model.templates.map(templateEntryToWorkspace);

  for (const projectEntry of model.projects) {
    if (projectEntry.file.projectKind === "game") {
      gameProjects.push(projectEntryToGame(projectEntry));
    } else {
      projects.push(projectEntryToDrama(projectEntry));
    }
  }

  return {
    schemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
    revision: 1,
    activeProjectId: model.activeProjectId ?? projects[0]?.id ?? null,
    projects,
    activeGameProjectId: model.activeGameProjectId ?? gameProjects[0]?.id ?? null,
    gameProjects,
    templates,
    activeTemplateId: model.activeTemplateId ?? templates[0]?.id ?? null
  };
}

function projectEntryToDrama(entry: VaultSemanticModel["projects"][number]): Project {
  const storyBlocks = entry.scenes.map(sceneToStoryBlock);
  const characters = entry.characters.map(characterToDomain);
  const notes = entry.notes.map(noteToDomain);
  const canvases = entry.narrativeViews.map((view) => narrativeViewToCanvas(view.file, storyBlocks));

  return {
    id: entry.file.id,
    name: entry.file.name,
    logline: entry.file.logline,
    contentRevision: entry.file.contentRevision,
    storyBlocks,
    canvases,
    activeCanvasId: entry.file.activeCanvasId ?? canvases[0]?.id ?? null,
    characters,
    notes,
    createdAt: entry.file.createdAt,
    updatedAt: entry.file.updatedAt
  };
}

function projectEntryToGame(entry: VaultSemanticModel["projects"][number]): GameProject {
  const base = projectEntryToDrama(entry);
  const overview = entry.worldOverview?.file;
  const maps = entry.maps.map(mapToDomain);

  return {
    ...base,
    game: {
      world: {
        overview: overview?.overview ?? "",
        history: {
          summary: overview?.historySummary ?? "",
          eras: entry.eras.map((eraEntry) => ({
            id: eraEntry.file.id,
            title: eraEntry.file.title,
            period: eraEntry.file.period,
            summary: eraEntry.file.summary,
            events: eraEntry.events.map((eventEntry) => ({
              id: eventEntry.file.id,
              title: eventEntry.file.title,
              time: eventEntry.file.time,
              description: eventEntry.file.description
            }))
          }))
        },
        maps
      },
      activeMapId: entry.file.activeMapId ?? maps[0]?.id ?? null
    }
  };
}

function sceneToStoryBlock(scene: { file: SceneFile }): StoryBlock {
  return {
    id: scene.file.id,
    title: scene.file.title,
    summary: scene.file.summary || scene.file.sections["正文"] || "",
    characters: [...scene.file.characters],
    emotion: scene.file.emotion,
    emotionLabel: scene.file.emotionLabel,
    characterDisplay: scene.file.characterDisplay,
    theory: scene.file.theory,
    notes: scene.file.sections["创作备注"] ?? ""
  };
}

function characterToDomain(entry: { file: CharacterFile }): Character {
  return {
    id: entry.file.id,
    name: entry.file.name,
    short: entry.file.short,
    color: entry.file.color,
    role: entry.file.role,
    goal: entry.file.goal,
    conflict: entry.file.conflict,
    arc: entry.file.arc
  };
}

function noteToDomain(entry: { file: NoteFile }): Note {
  return {
    id: entry.file.id,
    title: entry.file.title,
    category: entry.file.category,
    content: entry.file.body,
    pinned: entry.file.pinned,
    updatedAt: entry.file.updatedAt
  };
}

function mapToDomain(entry: { file: MapFile }): WorldMap {
  return {
    id: entry.file.id,
    parentId: entry.file.parentId,
    level: entry.file.level,
    timeSlice: entry.file.timeSlice,
    name: entry.file.name,
    description: entry.file.description,
    vectorDrawing: entry.file.vectorDrawing,
    points: entry.file.points.map((point) => ({ ...point }))
  };
}

function templateEntryToWorkspace(entry: { file: TemplateFile }): WorkspaceTemplate {
  return {
    id: entry.file.id,
    name: entry.file.name,
    summary: entry.file.summary,
    content: entry.file.body,
    preset: entry.file.preset as WorkspaceTemplate["preset"],
    createdAt: entry.file.createdAt,
    updatedAt: entry.file.updatedAt
  };
}

function narrativeViewToCanvas(
  view: NarrativeViewFile,
  storyBlocks: StoryBlock[]
): LinearCanvas | BranchCanvas {
  const base = {
    id: view.id,
    name: view.name,
    acts: view.acts.map((act) => ({ ...act })),
    createdAt: view.createdAt,
    updatedAt: view.updatedAt
  };
  if (view.viewKind === "linear") {
    return {
      ...base,
      type: "linear",
      placements: (view.placements ?? []).map((placement) => ({ ...placement }))
    };
  }
  return {
    ...base,
    type: "branch",
    nodes: (view.nodes ?? []).map((node) => ({ ...node })),
    edges: (view.edges ?? []).map((edge) => ({ ...edge })),
    actBreaks: [...(view.actBreaks ?? [])],
    routeSelections: { ...(view.routeSelections ?? {}) }
  };
}

function mapPointsEqual(
  left: import("../../domain/types").GameMapPoint[],
  right: import("../../domain/types").GameMapPoint[]
): boolean {
  if (left.length !== right.length) return false;
  for (const point of left) {
    const match = right.find((candidate) => candidate.id === point.id);
    if (!match) return false;
    if (
      point.name !== match.name ||
      point.x !== match.x ||
      point.y !== match.y ||
      point.kind !== match.kind ||
      point.description !== match.description ||
      point.linkedMapId !== match.linkedMapId ||
      point.relatedCharacterIds.join("\u0000") !== match.relatedCharacterIds.join("\u0000") ||
      point.relatedStoryBlockIds.join("\u0000") !== match.relatedStoryBlockIds.join("\u0000")
    ) {
      return false;
    }
  }
  return true;
}

function linearActsEqual(
  left: import("../../domain/types").ActDefinition[],
  right: import("../../domain/types").ActDefinition[]
): boolean {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    const act = left[index];
    const match = right[index];
    if (
      act.title !== match.title ||
      act.subtitle !== match.subtitle ||
      act.description !== match.description ||
      act.color !== match.color ||
      act.capacity !== match.capacity
    ) {
      return false;
    }
  }
  return true;
}

function linearPlacementsEqual(
  left: import("../../domain/types").LinearPlacement[],
  right: import("../../domain/types").LinearPlacement[]
): boolean {
  if (left.length !== right.length) return false;
  for (const placement of left) {
    const match = right.find((candidate) => candidate.id === placement.id);
    if (!match) return false;
    if (
      placement.blockId !== match.blockId ||
      placement.act !== match.act ||
      placement.order !== match.order
    ) {
      return false;
    }
  }
  return true;
}

function recordMapEqual(left: Record<string, string>, right: Record<string, string>): boolean {
  const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])];
  return keys.every((key) => left[key] === right[key]);
}

function textEqual(left: string | undefined, right: string | undefined): boolean {
  return (left ?? "").replace(/\r\n/g, "\n").trimEnd() === (right ?? "").replace(/\r\n/g, "\n").trimEnd();
}

export interface SemanticComparisonIssue {
  path: string;
  message: string;
}

export function compareWorkspaceSemantics(
  source: WorkspaceDocument,
  rebuilt: WorkspaceDocument
): SemanticComparisonIssue[] {
  const issues: SemanticComparisonIssue[] = [];

  if (source.schemaVersion !== rebuilt.schemaVersion) {
    issues.push({ path: "schemaVersion", message: "schema 版本不一致" });
  }
  if (source.activeProjectId !== rebuilt.activeProjectId) {
    issues.push({ path: "activeProjectId", message: "活动剧情项目不一致" });
  }
  if (source.activeGameProjectId !== rebuilt.activeGameProjectId) {
    issues.push({ path: "activeGameProjectId", message: "活动游戏项目不一致" });
  }
  if ((source.activeTemplateId ?? null) !== (rebuilt.activeTemplateId ?? null)) {
    issues.push({ path: "activeTemplateId", message: "活动模板不一致" });
  }

  if (source.projects.length !== rebuilt.projects.length) {
    issues.push({ path: "projects", message: "剧情项目数量不一致" });
  }
  if (source.gameProjects.length !== rebuilt.gameProjects.length) {
    issues.push({ path: "gameProjects", message: "游戏项目数量不一致" });
  }

  for (const project of source.projects) {
    const match = rebuilt.projects.find((candidate) => candidate.id === project.id);
    if (!match) {
      issues.push({ path: `projects/${project.id}`, message: "缺少剧情项目" });
      continue;
    }
    compareProjectSemantics(project, match, `projects/${project.id}`, issues, false);
  }

  for (const project of source.gameProjects) {
    const match = rebuilt.gameProjects.find((candidate) => candidate.id === project.id);
    if (!match) {
      issues.push({ path: `gameProjects/${project.id}`, message: "缺少游戏项目" });
      continue;
    }
    compareProjectSemantics(project, match, `gameProjects/${project.id}`, issues, true);
  }

  const sourceTemplates = source.templates ?? [];
  const rebuiltTemplates = rebuilt.templates ?? [];
  if (sourceTemplates.length !== rebuiltTemplates.length) {
    issues.push({ path: "templates", message: "模板数量不一致" });
  }
  for (const template of sourceTemplates) {
    const match = rebuiltTemplates.find((candidate) => candidate.id === template.id);
    if (!match) {
      issues.push({ path: `templates/${template.id}`, message: "缺少模板" });
      continue;
    }
    if (
      template.name !== match.name ||
      template.summary !== match.summary ||
      template.content !== match.content ||
      template.preset !== match.preset
    ) {
      issues.push({ path: `templates/${template.id}`, message: "模板内容不一致" });
    }
  }

  return issues;
}

function compareProjectSemantics(
  source: Project | GameProject,
  rebuilt: Project | GameProject,
  basePath: string,
  issues: SemanticComparisonIssue[],
  isGame: boolean
) {
  if (source.name !== rebuilt.name) issues.push({ path: basePath, message: "项目名称不一致" });
  if (source.logline !== rebuilt.logline) issues.push({ path: basePath, message: "简介不一致" });
  if (source.activeCanvasId !== rebuilt.activeCanvasId) {
    issues.push({ path: basePath, message: "活动画布不一致" });
  }
  if ("contentRevision" in source && source.contentRevision !== (rebuilt as Project).contentRevision) {
    issues.push({ path: basePath, message: "内容修订标记不一致" });
  }

  if (source.storyBlocks.length !== rebuilt.storyBlocks.length) {
    issues.push({ path: `${basePath}/storyBlocks`, message: "剧情块数量不一致" });
  }
  for (const block of source.storyBlocks) {
    const match = rebuilt.storyBlocks.find((candidate) => candidate.id === block.id);
    if (!match) {
      issues.push({ path: `${basePath}/storyBlocks/${block.id}`, message: "缺少剧情块" });
      continue;
    }
    if (
      block.title !== match.title ||
      !textEqual(block.summary, match.summary) ||
      !textEqual(block.notes, match.notes) ||
      block.theory !== match.theory ||
      block.emotion !== match.emotion ||
      (block.emotionLabel ?? "") !== (match.emotionLabel ?? "") ||
      (block.characterDisplay ?? "") !== (match.characterDisplay ?? "") ||
      block.characters.slice().sort().join("\u0000") !== match.characters.slice().sort().join("\u0000")
    ) {
      issues.push({ path: `${basePath}/storyBlocks/${block.id}`, message: "剧情块内容不一致" });
    }
  }

  if (source.characters.length !== rebuilt.characters.length) {
    issues.push({ path: `${basePath}/characters`, message: "角色数量不一致" });
  }
  for (const character of source.characters) {
    const match = rebuilt.characters.find((candidate) => candidate.id === character.id);
    if (!match) {
      issues.push({ path: `${basePath}/characters/${character.id}`, message: "缺少角色" });
      continue;
    }
    if (
      character.name !== match.name ||
      character.short !== match.short ||
      character.color !== match.color ||
      character.role !== match.role ||
      character.goal !== match.goal ||
      character.conflict !== match.conflict ||
      character.arc !== match.arc
    ) {
      issues.push({ path: `${basePath}/characters/${character.id}`, message: "角色内容不一致" });
    }
  }

  if (source.notes.length !== rebuilt.notes.length) {
    issues.push({ path: `${basePath}/notes`, message: "笔记数量不一致" });
  }
  for (const note of source.notes) {
    const match = rebuilt.notes.find((candidate) => candidate.id === note.id);
    if (!match) {
      issues.push({ path: `${basePath}/notes/${note.id}`, message: "缺少笔记" });
      continue;
    }
    if (
      note.title !== match.title ||
      note.category !== match.category ||
      note.content !== match.content ||
      note.pinned !== match.pinned
    ) {
      issues.push({ path: `${basePath}/notes/${note.id}`, message: "笔记内容不一致" });
    }
  }

  if (source.canvases.length !== rebuilt.canvases.length) {
    issues.push({ path: `${basePath}/canvases`, message: "画布数量不一致" });
  }
  for (const canvas of source.canvases) {
    const match = rebuilt.canvases.find((candidate) => candidate.id === canvas.id);
    if (!match) {
      issues.push({ path: `${basePath}/canvases/${canvas.id}`, message: "缺少画布" });
      continue;
    }
    if (canvas.name !== match.name || canvas.type !== match.type) {
      issues.push({ path: `${basePath}/canvases/${canvas.id}`, message: "画布元数据不一致" });
    }
    if (canvas.type === "linear" && match.type === "linear") {
      if (!linearActsEqual(canvas.acts, match.acts)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/acts`, message: "线性画布幕结构不一致" });
      }
      if (!linearPlacementsEqual(canvas.placements, match.placements)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/placements`, message: "线性画布布局不一致" });
      }
    }
    if (canvas.type === "branch" && match.type === "branch") {
      if (!linearActsEqual(canvas.acts, match.acts)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/acts`, message: "分支幕结构不一致" });
      }
      if (JSON.stringify(canvas.nodes) !== JSON.stringify(match.nodes)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/nodes`, message: "分支节点不一致" });
      }
      if (JSON.stringify(canvas.edges) !== JSON.stringify(match.edges)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/edges`, message: "分支连线不一致" });
      }
      if (JSON.stringify(canvas.actBreaks) !== JSON.stringify(match.actBreaks)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/actBreaks`, message: "分支幕分割不一致" });
      }
      if (!recordMapEqual(canvas.routeSelections, match.routeSelections)) {
        issues.push({ path: `${basePath}/canvases/${canvas.id}/routeSelections`, message: "分支路径选择不一致" });
      }
    }
  }

  if (isGame && "game" in source && "game" in rebuilt) {
    if (source.game.world.overview !== rebuilt.game.world.overview) {
      issues.push({ path: `${basePath}/world/overview`, message: "世界观概览不一致" });
    }
    if (source.game.world.history.summary !== rebuilt.game.world.history.summary) {
      issues.push({ path: `${basePath}/world/history/summary`, message: "历史摘要不一致" });
    }
    if (source.game.activeMapId !== rebuilt.game.activeMapId) {
      issues.push({ path: `${basePath}/activeMapId`, message: "活动地图不一致" });
    }
    if (source.game.world.history.eras.length !== rebuilt.game.world.history.eras.length) {
      issues.push({ path: `${basePath}/eras`, message: "时代数量不一致" });
    }
    for (const era of source.game.world.history.eras) {
      const matchEra = rebuilt.game.world.history.eras.find((candidate) => candidate.id === era.id);
      if (!matchEra) {
        issues.push({ path: `${basePath}/eras/${era.id}`, message: "缺少时代" });
        continue;
      }
      if (era.title !== matchEra.title || era.period !== matchEra.period || era.summary !== matchEra.summary) {
        issues.push({ path: `${basePath}/eras/${era.id}`, message: "时代内容不一致" });
      }
      if (era.events.length !== matchEra.events.length) {
        issues.push({ path: `${basePath}/eras/${era.id}/events`, message: "事件数量不一致" });
      }
      for (const event of era.events) {
        const matchEvent = matchEra.events.find((candidate) => candidate.id === event.id);
        if (!matchEvent) {
          issues.push({ path: `${basePath}/eras/${era.id}/events/${event.id}`, message: "缺少事件" });
          continue;
        }
        if (
          event.title !== matchEvent.title ||
          event.time !== matchEvent.time ||
          event.description !== matchEvent.description
        ) {
          issues.push({ path: `${basePath}/eras/${era.id}/events/${event.id}`, message: "事件内容不一致" });
        }
      }
    }
    if (source.game.world.maps.length !== rebuilt.game.world.maps.length) {
      issues.push({ path: `${basePath}/maps`, message: "地图数量不一致" });
    }
    for (const map of source.game.world.maps) {
      const matchMap = rebuilt.game.world.maps.find((candidate) => candidate.id === map.id);
      if (!matchMap) {
        issues.push({ path: `${basePath}/maps/${map.id}`, message: "缺少地图" });
        continue;
      }
      if (
        map.name !== matchMap.name ||
        map.description !== matchMap.description ||
        map.level !== matchMap.level ||
        map.parentId !== matchMap.parentId ||
        map.timeSlice !== matchMap.timeSlice ||
        JSON.stringify(map.vectorDrawing ?? null) !== JSON.stringify(matchMap.vectorDrawing ?? null) ||
        !mapPointsEqual(map.points, matchMap.points)
      ) {
        issues.push({ path: `${basePath}/maps/${map.id}`, message: "地图内容不一致" });
      }
    }
  }
}
