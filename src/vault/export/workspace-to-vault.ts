import { generateEntityId } from "../../domain/identity";
import type {
  BranchCanvas,
  GameProject,
  LinearCanvas,
  NarrativeCanvas,
  Project,
  WorkspaceDocument,
  WorkspaceTemplate
} from "../../domain/types";
import type { VaultFileSet } from "../model/entity-types";
import { slugifyPathSegment, VaultPath } from "../model/vault-path";
import { createContentHash, type FileVersion } from "../model/file-version";
import { detectLineEnding, type VersionedTextFile } from "../model/versioned-text-file";
import { createVaultManifest, serializeVaultManifest } from "../codec/manifest-codec";
import { createProjectFile, serializeProjectFile } from "../codec/project-codec";
import { createCharacterFile, serializeCharacterFile } from "../codec/character-codec";
import { createSceneFile, serializeSceneFile } from "../codec/scene-codec";
import { createNarrativeViewFile, serializeNarrativeViewFile } from "../codec/narrative-view-codec";
import { createNoteFile, serializeNoteFile } from "../codec/note-codec";
import {
  createWorldEraFile,
  createWorldEventFile,
  createWorldOverviewFile,
  serializeWorldEraFile,
  serializeWorldEventFile,
  serializeWorldOverviewFile
} from "../codec/world-codec";
import { createMapFile, serializeMapFile } from "../codec/map-codec";
import { createTemplateFile, serializeTemplateFile } from "../codec/template-codec";
import { projectNarrativeViewToJsonCanvas, serializeJsonCanvas } from "../json-canvas/narrative-canvas-projector";
import { VaultPathAllocator, allManagedPathsFromPlan, validateUniquePaths } from "./vault-path-allocator";

function versionedFile(path: VaultPath, content: string): VersionedTextFile {
  return {
    path,
    content,
    encoding: "utf-8",
    version: { hash: createContentHash(content) },
    lineEnding: detectLineEnding(content)
  };
}

function projectRoot(kind: "drama" | "game", name: string): VaultPath {
  const folder = kind === "game" ? "游戏" : "项目";
  return VaultPath.join(folder, slugifyPathSegment(name));
}

function scenePath(projectRootPath: VaultPath, title: string, id: string): VaultPath {
  return projectRootPath.child("场景").child(`${slugifyPathSegment(title, id)}.md`);
}

import { partitionVaultFiles } from "../export/vault-merge";
import { buildPathIndexFromFileSet, readVaultIdFromManifest, resolveEntityPath } from "./vault-path-index";

export interface WorkspaceExportOptions {
  vaultId?: string;
  previousSnapshot?: VaultFileSet | null;
}

export interface WorkspaceExportPlan {
  vaultId: string;
  fileSet: VaultFileSet;
  scenePathById: Map<string, VaultPath>;
}

export function exportWorkspaceToVault(
  document: WorkspaceDocument,
  vaultIdOrOptions?: string | WorkspaceExportOptions
): WorkspaceExportPlan {
  const options: WorkspaceExportOptions =
    typeof vaultIdOrOptions === "string" ? { vaultId: vaultIdOrOptions } : (vaultIdOrOptions ?? {});
  const previousSnapshot = options.previousSnapshot ?? null;
  const pathIndex = previousSnapshot ? buildPathIndexFromFileSet(previousSnapshot) : new Map();
  const allocator = new VaultPathAllocator();
  if (previousSnapshot) {
    allocator.registerExisting([
      previousSnapshot.manifest,
      ...previousSnapshot.files,
      ...previousSnapshot.canvasFiles
    ]);
    for (const [entityId, entityPath] of pathIndex) {
      if (entityId.endsWith("--canvas")) {
        allocator.registerOwned(entityPath, entityId);
      }
    }
  }
  const resolvedVaultId =
    options.vaultId ??
    (previousSnapshot ? readVaultIdFromManifest(previousSnapshot) : null) ??
    generateEntityId("vault");
  const files: VersionedTextFile[] = [];
  const canvasFiles: VersionedTextFile[] = [];
  const scenePathById = new Map<string, VaultPath>();
  const projectLinks: Array<{ id: string; name: string; path: string }> = [];
  const templateLinks: Array<{ id: string; name: string; path: string }> = [];

  const exportProject = (project: Project | GameProject, kind: "drama" | "game") => {
    const root = allocator.allocate(projectRoot(kind, project.name), project.id);
    const projectPath = allocator.allocate(
      resolveEntityPath(project.id, root.child("项目.md"), pathIndex),
      project.id
    );

    const projectFile = createProjectFile({
      id: project.id,
      projectKind: kind,
      name: project.name,
      logline: project.logline,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      contentRevision: "contentRevision" in project ? project.contentRevision : undefined,
      activeCanvasId: project.activeCanvasId,
      activeMapId: kind === "game" ? (project as GameProject).game.activeMapId : undefined,
      body: ""
    });
    files.push(versionedFile(projectPath, serializeProjectFile(projectFile)));
    projectLinks.push({ id: project.id, name: project.name, path: projectPath.toString() });

    for (const character of project.characters) {
      const path = allocator.allocate(
        resolveEntityPath(
          character.id,
          root.child("角色").child(`${slugifyPathSegment(character.name, character.id)}.md`),
          pathIndex
        ),
        character.id
      );
      const entity = createCharacterFile({
        id: character.id,
        projectId: project.id,
        name: character.name,
        short: character.short,
        color: character.color,
        role: character.role,
        goal: character.goal,
        conflict: character.conflict,
        arc: character.arc,
        body: ""
      });
      files.push(versionedFile(path, serializeCharacterFile(entity)));
    }

    for (const block of project.storyBlocks) {
      const path = allocator.allocate(
        resolveEntityPath(block.id, scenePath(root, block.title, block.id), pathIndex),
        block.id
      );
      scenePathById.set(block.id, path);
      const entity = createSceneFile({
        id: block.id,
        projectId: project.id,
        title: block.title,
        summary: block.summary,
        characters: [...block.characters],
        emotion: block.emotion,
        emotionLabel: block.emotionLabel,
        characterDisplay: block.characterDisplay,
        theory: block.theory,
        sections: {
          正文: block.summary,
          创作备注: block.notes
        },
        userBody: ""
      });
      files.push(versionedFile(path, serializeSceneFile(entity)));
    }

    for (const canvas of project.canvases) {
      const canvasStableId = `${canvas.id}--canvas`;
      const canvasPath = allocator.allocate(
        resolveEntityPath(
          canvasStableId,
          root.child("画布").child(`${slugifyPathSegment(canvas.name, canvas.id)}.canvas`),
          pathIndex
        ),
        canvasStableId
      );
      const canvasFileName = canvasPath.basename();
      const canvasMdPath = allocator.allocate(
        resolveEntityPath(
          canvas.id,
          root.child("画布").child(`${slugifyPathSegment(canvas.name, canvas.id)}.md`),
          pathIndex
        ),
        canvas.id
      );
      const view = createNarrativeViewFromCanvas(project.id, canvas, canvasFileName);
      files.push(versionedFile(canvasMdPath, serializeNarrativeViewFile(view)));

      const jsonCanvas = projectNarrativeViewToJsonCanvas(view, canvas, scenePathById);
      canvasFiles.push(versionedFile(canvasPath, serializeJsonCanvas(jsonCanvas)));
    }

    for (const note of project.notes) {
      const path = allocator.allocate(
        resolveEntityPath(
          note.id,
          root.child("笔记").child(`${slugifyPathSegment(note.title, note.id)}.md`),
          pathIndex
        ),
        note.id
      );
      const entity = createNoteFile({
        id: note.id,
        projectId: project.id,
        title: note.title,
        category: note.category,
        pinned: note.pinned,
        updatedAt: note.updatedAt,
        body: note.content
      });
      files.push(versionedFile(path, serializeNoteFile(entity)));
    }

    if (kind === "game") {
      const gameProject = project as GameProject;
      const worldOverviewId = `${project.id}-world-overview`;
      const worldPath = allocator.allocate(
        resolveEntityPath(worldOverviewId, root.child("世界观").child("概览.md"), pathIndex),
        worldOverviewId
      );
      const overview = createWorldOverviewFile({
        id: worldOverviewId,
        projectId: project.id,
        overview: gameProject.game.world.overview,
        historySummary: gameProject.game.world.history.summary,
        body: ""
      });
      files.push(versionedFile(worldPath, serializeWorldOverviewFile(overview)));

      for (const era of gameProject.game.world.history.eras) {
        const eraPath = allocator.allocate(
          resolveEntityPath(
            era.id,
            root.child("世界观").child("历史").child(`${slugifyPathSegment(era.title, era.id)}.md`),
            pathIndex
          ),
          era.id
        );
        const eraFile = createWorldEraFile({
          id: era.id,
          projectId: project.id,
          title: era.title,
          period: era.period,
          summary: era.summary,
          body: ""
        });
        files.push(versionedFile(eraPath, serializeWorldEraFile(eraFile)));

        for (const event of era.events) {
          const eventPath = allocator.allocate(
            resolveEntityPath(
              event.id,
              root
                .child("世界观")
                .child("历史")
                .child(`${slugifyPathSegment(era.title, era.id)}`)
                .child(`${slugifyPathSegment(event.title, event.id)}.md`),
              pathIndex
            ),
            event.id
          );
          const eventFile = createWorldEventFile({
            id: event.id,
            projectId: project.id,
            eraId: era.id,
            title: event.title,
            time: event.time,
            description: event.description,
            body: ""
          });
          files.push(versionedFile(eventPath, serializeWorldEventFile(eventFile)));
        }
      }

      for (const map of gameProject.game.world.maps) {
        const path = allocator.allocate(
          resolveEntityPath(
            map.id,
            root.child("地图").child(`${slugifyPathSegment(map.name, map.id)}.md`),
            pathIndex
          ),
          map.id
        );
        const mapFile = createMapFile({
          id: map.id,
          projectId: project.id,
          parentId: map.parentId,
          level: map.level,
          timeSlice: map.timeSlice,
          name: map.name,
          description: map.description,
          vectorDrawing: map.vectorDrawing,
          points: map.points.map((point) => ({ ...point })),
          body: ""
        });
        files.push(versionedFile(path, serializeMapFile(mapFile)));
      }
    }
  };

  for (const project of document.projects) exportProject(project, "drama");
  for (const project of document.gameProjects) exportProject(project, "game");

  const templates = document.templates ?? [];
  for (const template of templates) {
    const path = allocator.allocate(
      resolveEntityPath(
        template.id,
        VaultPath.join("模板", `${slugifyPathSegment(template.name, template.id)}.md`),
        pathIndex
      ),
      template.id
    );
    const entity = createTemplateFile({
      id: template.id,
      name: template.name,
      summary: template.summary,
      preset: template.preset,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
      body: template.content
    });
    files.push(versionedFile(path, serializeTemplateFile(entity)));
    templateLinks.push({ id: template.id, name: template.name, path: path.toString() });
  }

  const manifest = createVaultManifest({
    id: resolvedVaultId,
    projectLinks,
    templateLinks,
    title: "ActCanvas Vault",
    body: "",
    extra: {
      "active-project-id": document.activeProjectId,
      "active-game-project-id": document.activeGameProjectId,
      "active-template-id": document.activeTemplateId ?? null
    }
  });
  const manifestPath = VaultPath.fromString("ActCanvas.md");
  const manifestContent = serializeVaultManifest(manifest);

  const fileSet = {
      manifest: versionedFile(manifestPath, manifestContent),
      files,
      canvasFiles,
      preservedFiles: previousSnapshot?.preservedFiles ?? []
    };
  const pathIssues = validateUniquePaths(allManagedPathsFromPlan(fileSet));
  if (pathIssues.length) {
    throw new Error(pathIssues.map((item) => item.message).join("；"));
  }

  return {
    vaultId: resolvedVaultId,
    fileSet,
    scenePathById
  };
}

function createNarrativeViewFromCanvas(
  projectId: string,
  canvas: NarrativeCanvas,
  canvasFileName: string
) {
  if (canvas.type === "linear") {
    return createNarrativeViewFile({
      id: canvas.id,
      projectId,
      viewKind: "linear",
      name: canvas.name,
      canvasFile: canvasFileName,
      acts: canvas.acts.map((act) => ({ ...act })),
      createdAt: canvas.createdAt,
      updatedAt: canvas.updatedAt,
      placements: canvas.placements.map((placement) => ({ ...placement })),
      body: ""
    });
  }
  const branch = canvas as BranchCanvas;
  return createNarrativeViewFile({
    id: canvas.id,
    projectId,
    viewKind: "branch",
    name: canvas.name,
    canvasFile: canvasFileName,
    acts: canvas.acts.map((act) => ({ ...act })),
    createdAt: canvas.createdAt,
    updatedAt: canvas.updatedAt,
    nodes: branch.nodes.map((node) => ({ ...node })),
    edges: branch.edges.map((edge) => ({ ...edge })),
    actBreaks: [...branch.actBreaks],
    routeSelections: { ...branch.routeSelections },
    body: ""
  });
}

export type { WorkspaceTemplate };
