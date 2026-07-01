import type { WorkspaceDocument } from "../../domain/types";

export type VaultFieldPersistence = "persisted" | "excluded-with-warning" | "metadata-only";

export interface WorkspaceFieldSpec {
  path: string;
  persistence: VaultFieldPersistence;
  compareInSemantics: boolean;
  warning?: string;
}

export const WORKSPACE_DOCUMENT_FIELD_MATRIX: WorkspaceFieldSpec[] = [
  { path: "schemaVersion", persistence: "persisted", compareInSemantics: true },
  { path: "revision", persistence: "excluded-with-warning", compareInSemantics: false, warning: "工作区修订号不入 Vault" },
  { path: "activeProjectId", persistence: "persisted", compareInSemantics: true },
  { path: "activeGameProjectId", persistence: "persisted", compareInSemantics: true },
  { path: "activeTemplateId", persistence: "persisted", compareInSemantics: true },
  { path: "projects[].id", persistence: "persisted", compareInSemantics: true },
  { path: "projects[].name", persistence: "persisted", compareInSemantics: true },
  { path: "projects[].logline", persistence: "persisted", compareInSemantics: true },
  { path: "projects[].createdAt", persistence: "metadata-only", compareInSemantics: false },
  { path: "projects[].updatedAt", persistence: "metadata-only", compareInSemantics: false },
  { path: "projects[].contentRevision", persistence: "persisted", compareInSemantics: true },
  { path: "projects[].activeCanvasId", persistence: "persisted", compareInSemantics: true },
  { path: "projects[].storyBlocks[].characterDisplay", persistence: "persisted", compareInSemantics: true },
  {
    path: "projects[].storyBlocks[].aiOptimization",
    persistence: "excluded-with-warning",
    compareInSemantics: false,
    warning: "剧情块 aiOptimization 仅保留在 IndexedDB，导出 Vault 时将丢失"
  },
  {
    path: "projects[].characters[].aiOptimization",
    persistence: "excluded-with-warning",
    compareInSemantics: false,
    warning: "角色 aiOptimization 仅保留在 IndexedDB，导出 Vault 时将丢失"
  },
  {
    path: "projects[].canvases[].aiOptimization",
    persistence: "excluded-with-warning",
    compareInSemantics: false,
    warning: "画布 aiOptimization 仅保留在 IndexedDB，导出 Vault 时将丢失"
  },
  { path: "projects[].canvases[].createdAt", persistence: "metadata-only", compareInSemantics: false },
  { path: "projects[].canvases[].updatedAt", persistence: "metadata-only", compareInSemantics: false },
  { path: "projects[].notes[].updatedAt", persistence: "metadata-only", compareInSemantics: false },
  { path: "templates[].createdAt", persistence: "metadata-only", compareInSemantics: false },
  { path: "templates[].updatedAt", persistence: "metadata-only", compareInSemantics: false }
];

export interface VaultExportWarning {
  path: string;
  message: string;
}

function hasAiOptimization(value: unknown): boolean {
  return Boolean(value && typeof value === "object");
}

export function collectVaultExportWarnings(document: WorkspaceDocument): VaultExportWarning[] {
  const warnings: VaultExportWarning[] = [];
  if (document.revision) {
    warnings.push({ path: "revision", message: "工作区修订号不入 Vault，round-trip 后 revision 将重置" });
  }
  for (const project of [...document.projects, ...document.gameProjects]) {
    const base = document.projects.some((item) => item.id === project.id) ? `projects/${project.id}` : `gameProjects/${project.id}`;
    for (const block of project.storyBlocks) {
      if (hasAiOptimization(block.aiOptimization)) {
        warnings.push({ path: `${base}/storyBlocks/${block.id}/aiOptimization`, message: "剧情块 aiOptimization 不会写入 Vault" });
      }
    }
    for (const character of project.characters) {
      if (hasAiOptimization(character.aiOptimization)) {
        warnings.push({ path: `${base}/characters/${character.id}/aiOptimization`, message: "角色 aiOptimization 不会写入 Vault" });
      }
    }
    for (const canvas of project.canvases) {
      if (hasAiOptimization(canvas.aiOptimization)) {
        warnings.push({ path: `${base}/canvases/${canvas.id}/aiOptimization`, message: "画布 aiOptimization 不会写入 Vault" });
      }
    }
  }
  return warnings;
}
