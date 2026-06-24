import type { WorkspaceDocument, WorkspaceTemplate } from "../domain/types";

interface Identifiable {
  id: string;
}

export interface IncrementalImportCounts {
  storyProjects: number;
  gameProjects: number;
  templates: number;
}

export interface IncrementalWorkspaceImport {
  document: WorkspaceDocument;
  added: IncrementalImportCounts;
  skipped: IncrementalImportCounts;
}

function mergeCollection<T extends Identifiable>(
  current: T[],
  incoming: T[]
): { merged: T[]; added: number; skipped: number } {
  const existingIds = new Set(current.map((item) => item.id));
  const additions: T[] = [];
  let skipped = 0;
  for (const item of incoming) {
    if (existingIds.has(item.id)) {
      skipped += 1;
      continue;
    }
    existingIds.add(item.id);
    additions.push(item);
  }
  return { merged: [...current, ...additions], added: additions.length, skipped };
}

function resolveActiveId<T extends Identifiable>(
  currentActiveId: string | null,
  currentItems: T[],
  incomingActiveId: string | null,
  mergedItems: T[]
): string | null {
  if (currentActiveId && mergedItems.some((item) => item.id === currentActiveId)) {
    return currentActiveId;
  }
  if (currentItems.length === 0 && incomingActiveId && mergedItems.some((item) => item.id === incomingActiveId)) {
    return incomingActiveId;
  }
  return mergedItems[0]?.id || null;
}

export function mergeWorkspaceIncrementally(
  current: WorkspaceDocument,
  incoming: WorkspaceDocument
): IncrementalWorkspaceImport {
  const currentCopy = structuredClone(current);
  const incomingCopy = structuredClone(incoming);
  const currentTemplates = Array.isArray(currentCopy.templates) ? currentCopy.templates : [];
  const incomingTemplates = Array.isArray(incomingCopy.templates) ? incomingCopy.templates : [];
  const stories = mergeCollection(currentCopy.projects, incomingCopy.projects);
  const games = mergeCollection(currentCopy.gameProjects, incomingCopy.gameProjects);
  const templates = mergeCollection<WorkspaceTemplate>(currentTemplates, incomingTemplates);

  return {
    document: {
      ...currentCopy,
      projects: stories.merged,
      activeProjectId: resolveActiveId(
        currentCopy.activeProjectId,
        currentCopy.projects,
        incomingCopy.activeProjectId,
        stories.merged
      ),
      gameProjects: games.merged,
      activeGameProjectId: resolveActiveId(
        currentCopy.activeGameProjectId,
        currentCopy.gameProjects,
        incomingCopy.activeGameProjectId,
        games.merged
      ),
      templates: templates.merged,
      activeTemplateId: resolveActiveId(
        currentCopy.activeTemplateId || null,
        currentTemplates,
        incomingCopy.activeTemplateId || null,
        templates.merged
      )
    },
    added: {
      storyProjects: stories.added,
      gameProjects: games.added,
      templates: templates.added
    },
    skipped: {
      storyProjects: stories.skipped,
      gameProjects: games.skipped,
      templates: templates.skipped
    }
  };
}
