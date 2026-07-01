/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import type { WorkspaceDocument } from "../../src/domain/types";
import { BrowserVaultRepository } from "../../src/infrastructure/browser-fs/browser-vault-repository";
import { createMemoryDirectoryHandle } from "../../src/infrastructure/browser-fs/memory-directory-handle";
import { FakeFilesystemVaultRepository } from "../../src/infrastructure/browser-fs/fake-filesystem-vault-repository";
import {
  createVaultZipBlob,
  readZipEntriesFromCentralDirectory
} from "../../src/infrastructure/browser-fs/vault-zip-exporter";
import { VaultPath } from "../../src/vault/model/vault-path";
import { createContentHash } from "../../src/vault/model/file-version";
import { parseVaultEntityFile } from "../../src/vault/codec/parse-vault-file";
import { buildVaultChangeSet } from "../../src/vault/sync/vault-change-set";
import {
  buildExportPlan,
  commitVaultUnitOfWork,
  compareWorkspaceSemantics,
  exportWorkspaceToVault,
  hashesAfterCommit,
  parseVaultFileSet,
  semanticModelToWorkspaceDocument
} from "../../src/vault";
import { partitionVaultFiles } from "../../src/vault/export/vault-merge";
import { collectVaultExportWarnings } from "../../src/vault/semantic/workspace-field-matrix";
import {
  clearPersistedVaultJournal,
  persistVaultJournal,
  readPersistedVaultJournal,
  recoverPersistedVaultJournal
} from "../../src/vault/repository/vault-recovery-store";
import type { VaultRepository } from "../../src/vault/repository/vault-repository-types";
import { workspaceFixture } from "./fixtures/vault-round2-fixture";

function versionedFile(path: string, content: string) {
  return {
    path: VaultPath.fromString(path),
    content,
    encoding: "utf-8" as const,
    version: { hash: createContentHash(content), updatedAt: "2026-06-10T00:00:00.000Z" },
    lineEnding: "lf" as const
  };
}

function worldOverviewFromPlan(plan: ReturnType<typeof exportWorkspaceToVault>) {
  return plan.fileSet.files.find((file) => {
    const parsed = parseVaultEntityFile(file.content, file.path.toString());
    return parsed.ok && parsed.value?.type === "world-overview";
  });
}

describe("vault round 3 acceptance", () => {
  test("consecutive saves produce empty change set", async () => {
    const source = workspaceFixture();
    const plan = buildExportPlan(source, { previousSnapshot: null });
    const repo = FakeFilesystemVaultRepository.fromFileSet(plan.fileSet);
    const snapshot = await repo.open();
    const hashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
    const first = await commitVaultUnitOfWork(repo, source, hashes, snapshot.fileSet, {
      pathsOnDisk: snapshot.pathsOnDisk
    });
    expect(first.result.ok).toBe(true);
    const after = await repo.open();
    const secondPlan = buildExportPlan(source, { previousSnapshot: after.fileSet });
    const changes = buildVaultChangeSet(
      secondPlan,
      after.fileSet,
      hashesAfterCommit(after.fileSet, after.pathsOnDisk),
      after.pathsOnDisk
    );
    expect(changes).toEqual([]);
  });

  test("world overview id and path stay stable across exports", () => {
    const source = workspaceFixture();
    const first = buildExportPlan(source, { previousSnapshot: null });
    const overview1 = worldOverviewFromPlan(first);
    expect(overview1).toBeDefined();
    const id1 = parseVaultEntityFile(overview1!.content, overview1!.path.toString()).value?.id;
    expect(id1).toBe("game-1-world-overview");

    const second = buildExportPlan(source, { previousSnapshot: first.fileSet });
    const overview2 = worldOverviewFromPlan(second);
    expect(overview2!.path.toString()).toBe(overview1!.path.toString());
    expect(parseVaultEntityFile(overview2!.content, overview2!.path.toString()).value?.id).toBe(id1);
    expect(overview2!.content).toBe(overview1!.content);
  });

  test("managed entity in 归档/ is recognized and triggers rename on save", () => {
    const source = workspaceFixture();
    const first = exportWorkspaceToVault(source);
    const scene = first.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const archivedPath = `归档/${scene.path.basename()}`;
    const archivedFile = { ...scene, path: VaultPath.fromString(archivedPath) };
    const { managed } = partitionVaultFiles([archivedFile]);
    expect(managed.length).toBe(1);

    const diskSet = {
      ...first.fileSet,
      files: first.fileSet.files.filter((f) => f.path.toString() !== scene.path.toString()).concat([archivedFile])
    };
    const pathsOnDisk = new Set([
      first.fileSet.manifest.path.toString(),
      archivedPath,
      ...first.fileSet.canvasFiles.map((f) => f.path.toString())
    ]);
    const plan = buildExportPlan(source, { previousSnapshot: first.fileSet });
    const changes = buildVaultChangeSet(
      plan,
      diskSet,
      hashesAfterCommit(diskSet, pathsOnDisk),
      pathsOnDisk
    );
    expect(changes.some((change) => change.op === "move" && change.moveFrom?.toString() === archivedPath)).toBe(true);
  });

  test("browser FS empty directory initializes manifest as create", async () => {
    const handle = createMemoryDirectoryHandle("empty-vault");
    const repo = new BrowserVaultRepository(handle);
    const snapshot = await repo.open();
    expect(snapshot.pathsOnDisk?.size ?? 0).toBe(0);
    const source = workspaceFixture();
    const plan = buildExportPlan(source, { previousSnapshot: snapshot.fileSet });
    const changes = buildVaultChangeSet(plan, snapshot.fileSet, {}, snapshot.pathsOnDisk);
    const manifestChange = changes.find((change) => change.path.toString() === "ActCanvas.md");
    expect(manifestChange?.op).toBe("create");
    expect(manifestChange?.expectedHash).toBeUndefined();
    const outcome = await commitVaultUnitOfWork(repo, source, {}, snapshot.fileSet, {
      pathsOnDisk: snapshot.pathsOnDisk
    });
    expect(outcome.result.ok).toBe(true);
    const after = await repo.open();
    expect(after.pathsOnDisk?.has("ActCanvas.md")).toBe(true);
  });

  test("journal recovery failure keeps pending journal for next startup", async () => {
    let recoveryAttempt = 0;
    let journalCleared = false;
    const repo: VaultRepository = {
      kind: "memory",
      async open() {
        return {
          fileSet: { manifest: versionedFile("ActCanvas.md", ""), files: [], canvasFiles: [] },
          entries: [],
          pathsOnDisk: new Set<string>()
        };
      },
      async read(path) {
        if (path.toString() === "项目/a.md") {
          return { file: versionedFile("项目/a.md", "mutated\n") };
        }
        return { file: null };
      },
      async list() {
        return [];
      },
      async commit() {
        recoveryAttempt += 1;
        return { ok: false, conflicts: [{ path: "项目/a.md", reason: "模拟恢复失败" }], written: [] };
      },
      async writeRecoveryFile(_path, content) {
        journalPayload = content;
      },
      async readRecoveryFile() {
        return journalPayload;
      },
      async clearRecoveryFile() {
        journalCleared = true;
      }
    };
    let journalPayload: string | null = null;
    await persistVaultJournal(
      repo,
      [{ path: "项目/a.md", previousContent: "original\n" }],
      [{ op: "update", path: VaultPath.fromString("项目/a.md"), content: "mutated\n" }]
    );
    expect(await readPersistedVaultJournal(repo)).not.toBeNull();
    const recovered = await recoverPersistedVaultJournal(repo);
    expect(recovered).toBe("failed");
    expect(recoveryAttempt).toBeGreaterThan(0);
    expect(journalCleared).toBe(false);
    expect(await readPersistedVaultJournal(repo)).not.toBeNull();
    await clearPersistedVaultJournal(repo);
  });

  test("browser move validates moveFrom hash not destination path", async () => {
    const handle = createMemoryDirectoryHandle("move-vault");
    const repo = new BrowserVaultRepository(handle);
    const source = workspaceFixture();
    const init = await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    expect(init.result.ok).toBe(true);
    const snapshot = await repo.open();
    const scene = snapshot.fileSet.files.find((file) => file.path.toString().includes("场景"))!;
    const dest = scene.path.toString().replace("场景", "归档");
    const hashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
    const conflict = await repo.commit([
      {
        op: "move",
        path: VaultPath.fromString(dest),
        moveFrom: scene.path,
        content: scene.content,
        expectedHash: "deadbeef"
      }
    ]);
    expect(conflict.ok).toBe(false);
    expect(conflict.written).toEqual([]);
    const ok = await repo.commit([
      {
        op: "move",
        path: VaultPath.fromString(dest),
        moveFrom: scene.path,
        content: scene.content,
        expectedHash: hashes[scene.path.toString()]
      }
    ]);
    expect(ok.ok).toBe(true);
    expect((await repo.read(VaultPath.fromString(dest))).file?.content).toBe(scene.content);
    expect((await repo.read(scene.path)).file).toBeNull();
  });

  test("duplicate named canvases reference distinct canvas files", () => {
    const source: WorkspaceDocument = {
      ...workspaceFixture(),
      projects: [
        {
          ...workspaceFixture().projects[0],
          canvases: [
            {
              id: "canvas-a",
              name: "主线",
              type: "linear",
              acts: [{ title: "建置", subtitle: "", description: "", color: "#111", capacity: 4 }],
              placements: [],
              createdAt: "2026-06-10T00:00:00.000Z",
              updatedAt: "2026-06-10T00:00:00.000Z"
            },
            {
              id: "canvas-b",
              name: "主线",
              type: "linear",
              acts: [{ title: "建置", subtitle: "", description: "", color: "#222", capacity: 4 }],
              placements: [],
              createdAt: "2026-06-10T00:00:00.000Z",
              updatedAt: "2026-06-10T00:00:00.000Z"
            }
          ]
        }
      ]
    };
    const plan = exportWorkspaceToVault(source);
    const views = plan.fileSet.files.filter((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "narrative-view";
    });
    expect(views.length).toBe(2);
    expect(plan.fileSet.canvasFiles.length).toBe(2);
    for (const view of views) {
      const parsed = parseVaultEntityFile(view.content, view.path.toString());
      expect(parsed.ok).toBe(true);
      const canvasFile = (parsed.value as { canvasFile?: string }).canvasFile;
      expect(canvasFile).toBeTruthy();
      const canvas = plan.fileSet.canvasFiles.find((file) => file.path.basename() === canvasFile);
      expect(canvas).toBeDefined();
    }
    expect(new Set(plan.fileSet.canvasFiles.map((f) => f.path.toString())).size).toBe(2);
  });

  test("field mutation smoke matrix covers representative leaf fields", () => {
    const base = workspaceFixture();
    const mutations: Array<{ label: string; mutate: (doc: WorkspaceDocument) => WorkspaceDocument }> = [
      {
        label: "activeProjectId",
        mutate: (doc) => ({ ...doc, activeProjectId: "other" })
      },
      {
        label: "project.name",
        mutate: (doc) => ({
          ...doc,
          projects: [{ ...doc.projects[0], name: "改名作品" }]
        })
      },
      {
        label: "storyBlock.summary",
        mutate: (doc) => ({
          ...doc,
          projects: [
            {
              ...doc.projects[0],
              storyBlocks: [{ ...doc.projects[0].storyBlocks[0], summary: "新摘要" }]
            }
          ]
        })
      },
      {
        label: "storyBlock.characterDisplay",
        mutate: (doc) => ({
          ...doc,
          projects: [
            {
              ...doc.projects[0],
              storyBlocks: [{ ...doc.projects[0].storyBlocks[0], characterDisplay: "角色A,角色B" }]
            }
          ]
        })
      },
      {
        label: "note.content",
        mutate: (doc) => ({
          ...doc,
          projects: [
            {
              ...doc.projects[0],
              notes: [{ ...doc.projects[0].notes[0], content: "新笔记正文" }]
            }
          ]
        })
      },
      {
        label: "game.world.overview",
        mutate: (doc) => ({
          ...doc,
          gameProjects: [
            {
              ...doc.gameProjects[0],
              game: {
                ...doc.gameProjects[0].game,
                world: { ...doc.gameProjects[0].game.world, overview: "新世界概述" }
              }
            }
          ]
        })
      },
      {
        label: "template.content",
        mutate: (doc) => ({
          ...doc,
          templates: [{ ...(doc.templates ?? [])[0], content: "新模板正文" }]
        })
      }
    ];

    const exported = buildExportPlan(base, { previousSnapshot: null });
    const hashes = hashesAfterCommit(exported.fileSet);
    for (const mutation of mutations) {
      const mutated = mutation.mutate(structuredClone(base));
      const plan = buildExportPlan(mutated, { previousSnapshot: exported.fileSet });
      const changes = buildVaultChangeSet(plan, exported.fileSet, hashes);
      expect(changes.length, `mutation ${mutation.label} should produce changes`).toBeGreaterThan(0);
      const parsed = parseVaultFileSet(plan.fileSet);
      expect(parsed.errors, `mutation ${mutation.label} parse`).toEqual([]);
      const rebuilt = semanticModelToWorkspaceDocument(parsed.model);
      const issues = compareWorkspaceSemantics(mutated, rebuilt);
      expect(issues, `mutation ${mutation.label} round-trip`).toEqual([]);
    }
  });

  test("aiOptimization export emits explicit warnings", () => {
    const source = structuredClone(workspaceFixture());
    source.projects[0].storyBlocks[0].aiOptimization = {
      sourceCanvasId: "linear-1",
      sourceBlockIds: ["block-1"],
      sourceItemId: "item-1"
    };
    const warnings = collectVaultExportWarnings(source);
    expect(warnings.some((item) => item.path.includes("aiOptimization"))).toBe(true);
  });

  test("ZIP uses UTF-8 flag and central directory reads Chinese paths", async () => {
    const source = workspaceFixture();
    const plan = buildExportPlan(source, { previousSnapshot: null });
    const chinese = versionedFile("项目/笔记/中文路径.md", "# 中文\n");
    const zipPlan = {
      ...plan,
      fileSet: {
        ...plan.fileSet,
        preservedFiles: [...(plan.fileSet.preservedFiles ?? []), chinese]
      }
    };
    const blob = createVaultZipBlob(zipPlan.fileSet);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const entries = readZipEntriesFromCentralDirectory(bytes);
    expect(entries.some((entry) => entry.path === "项目/笔记/中文路径.md")).toBe(true);
    expect(entries.find((entry) => entry.path === "项目/笔记/中文路径.md")?.content).toBe("# 中文\n");
  });
});
