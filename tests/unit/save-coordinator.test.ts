import { describe, expect, test } from "vitest";
import { SaveCoordinator, type SaveStatusDetail } from "../../src/application/save-coordinator";
import type { WorkspaceDocument } from "../../src/domain/types";
import type { WorkspaceRepository } from "../../src/persistence/indexeddb-repository";

function document(name: string): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 0,
    activeProjectId: null,
    projects: [],
    activeGameProjectId: null,
    gameProjects: [],
    marker: name
  } as WorkspaceDocument;
}

class MemoryRepository implements WorkspaceRepository {
  saved: WorkspaceDocument[] = [];

  async load() {
    return this.saved.at(-1) || null;
  }

  async save(value: WorkspaceDocument) {
    this.saved.push(structuredClone(value));
  }

  async reset() {
    this.saved = [];
  }

  async createSnapshot() {}

  async listSnapshots() {
    return [];
  }
}

describe("SaveCoordinator", () => {
  test("coalesces pending changes and saves the latest revision", async () => {
    const repository = new MemoryRepository();
    const statuses: SaveStatusDetail[] = [];
    const coordinator = new SaveCoordinator(repository, 0, (detail) => statuses.push(detail), 60_000);

    coordinator.request(document("first"));
    coordinator.request(document("second"));
    await coordinator.flush();

    expect(repository.saved).toHaveLength(1);
    expect(repository.saved[0].revision).toBe(2);
    expect((repository.saved[0] as WorkspaceDocument & { marker: string }).marker).toBe("second");
    expect(statuses.at(-1)?.status).toBe("saved");
  });

  test("does not create a new revision for identical content", () => {
    const repository = new MemoryRepository();
    const coordinator = new SaveCoordinator(repository, 4, () => {}, 60_000);
    expect(coordinator.request(document("same"))).toBe(5);
    expect(coordinator.request(document("same"))).toBe(5);
  });

  test("concurrent flush callers wait for the active save and its latest pending document", async () => {
    let releaseFirstSave: (() => void) | undefined;
    const firstSaveStarted = new Promise<void>((resolve) => {
      releaseFirstSave = resolve;
    });
    let saveCount = 0;
    const repository = new MemoryRepository();
    repository.save = async (value) => {
      saveCount += 1;
      if (saveCount === 1) await firstSaveStarted;
      repository.saved.push(structuredClone(value));
    };
    const coordinator = new SaveCoordinator(repository, 0, () => {}, 60_000);

    coordinator.request(document("first"));
    const firstFlush = coordinator.flush();
    await Promise.resolve();
    coordinator.request(document("second"));
    const secondFlush = coordinator.flush();
    releaseFirstSave?.();
    await secondFlush;
    await firstFlush;

    expect(repository.saved.map((item) => (item as WorkspaceDocument & { marker: string }).marker)).toEqual([
      "first",
      "second"
    ]);
    expect(coordinator.hasPendingChanges()).toBe(false);
  });
});
