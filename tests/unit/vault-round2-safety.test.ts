/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import type { WorkspaceDocument } from "../../src/domain/types";
import { WorkspaceSession } from "../../src/bootstrap/workspace-session";
import { SaveCoordinator } from "../../src/application/save-coordinator";
import { VaultPath } from "../../src/vault/model/vault-path";
import { createContentHash } from "../../src/vault/model/file-version";
import {
  buildExportPlan,
  commitVaultUnitOfWork,
  compareWorkspaceSemantics,
  exportWorkspaceToVault,
  parseVaultFileSet,
  semanticModelToWorkspaceDocument
} from "../../src/vault";
import { partitionVaultFiles } from "../../src/vault/export/vault-merge";
import { isPreservedVaultPath } from "../../src/vault/export/vault-managed-paths";
import {
  FakeFilesystemVaultRepository,
  reopenFakeRepoAfterCrash
} from "../../src/infrastructure/browser-fs/fake-filesystem-vault-repository";
import { createVaultZipBlob, extractVaultZipEntries } from "../../src/infrastructure/browser-fs/vault-zip-exporter";
import { filterManagedWatchPaths } from "../../src/vault/export/vault-managed-paths";
import { workspaceFixture as exportFixture } from "./fixtures/vault-round2-fixture";

function versionedFile(path: string, content: string) {
  return {
    path: VaultPath.fromString(path),
    content,
    encoding: "utf-8" as const,
    version: { hash: createContentHash(content), updatedAt: "2026-06-10T00:00:00.000Z" },
    lineEnding: "lf" as const
  };
}

function legacyStub(document: WorkspaceDocument) {
  return {
    async load() {
      return document;
    },
    async save() {},
    async reset() {},
    async createSnapshot() {},
    async listSnapshots() {
      return [];
    }
  };
}

describe("vault round 2 data safety", () => {
  test("preserved obsidian notes and attachments stay byte-identical after save", async () => {
    const source = exportFixture();
    const repo = new FakeFilesystemVaultRepository();
    const obsidian = versionedFile(".obsidian/workspace.json", '{"main":true}\n');
    const attachment = versionedFile("attachments/photo.bin", "\x00\x01binary");
    const note = versionedFile("我的笔记.md", "# 普通笔记\n不被管理\n");
    repo.loadFileSet({
      manifest: versionedFile("ActCanvas.md", ""),
      files: [],
      canvasFiles: [],
      preservedFiles: [obsidian, attachment, note]
    });
    const initialized = await new WorkspaceSession(legacyStub(source) as never, new SaveCoordinator(legacyStub(source) as never, 0, () => {}), () => {}, () => {})
      .initializeEmptyVault(source, repo);
    expect(initialized.ok).toBe(true);
    const after = await repo.open();
    const preserved = after.fileSet.preservedFiles ?? [];
    expect(preserved.find((f) => f.path.toString() === ".obsidian/workspace.json")?.content).toBe('{"main":true}\n');
    expect(preserved.find((f) => f.path.toString() === "attachments/photo.bin")?.content).toBe("\x00\x01binary");
    expect(preserved.find((f) => f.path.toString() === "我的笔记.md")?.content).toBe("# 普通笔记\n不被管理\n");
  });

  test("managed territory parse failure is an error not preserved", () => {
    const broken = versionedFile("项目/坏/场景/坏.md", "# not yaml");
    const { managed, preserved, errors } = partitionVaultFiles([broken]);
    expect(managed.length).toBe(1);
    expect(preserved.length).toBe(0);
    expect(errors.length).toBe(1);
  });

  test("deleting managed entity only removes its managed files", async () => {
    const source = exportFixture();
    const exported = exportWorkspaceToVault(source);
    const repo = FakeFilesystemVaultRepository.fromFileSet(exported.fileSet);
    const removed = {
      ...source,
      projects: [{ ...source.projects[0], storyBlocks: [] }]
    };
    const outcome = await commitVaultUnitOfWork(repo, removed, {}, exported.fileSet);
    expect(outcome.result.ok).toBe(true);
    const snapshot = await repo.open();
    expect(snapshot.fileSet.files.some((f) => f.path.toString().includes("场景"))).toBe(false);
    expect(snapshot.fileSet.manifest.content.length).toBeGreaterThan(0);
  });

  test("duplicate named entities get unique paths and round trip", () => {
    const source = exportFixture();
    const duplicate = {
      ...source,
      projects: [
        source.projects[0],
        { ...source.projects[0], id: "project-2", name: source.projects[0].name }
      ]
    };
    const exported = exportWorkspaceToVault(duplicate);
    const paths = exported.fileSet.files.map((f) => f.path.toString());
    expect(new Set(paths).size).toBe(paths.length);
    const parsed = parseVaultFileSet(exported.fileSet);
    expect(parsed.errors).toEqual([]);
    expect(compareWorkspaceSemantics(duplicate, semanticModelToWorkspaceDocument(parsed.model))).toEqual([]);
  });

  test("accept external rejects invalid vault", async () => {
    const source = exportFixture();
    const session = new WorkspaceSession(
      legacyStub(source) as never,
      new SaveCoordinator(legacyStub(source) as never, 0, () => {}),
      () => {},
      () => {}
    );
    await session.activateFakeVaultSession(source);
    const scene = (await session["vaultRepository"]!.open()).fileSet.files[0];
    session.simulateTestVaultExternalWrite(scene.path.toString(), "broken");
    const result = await session.resolveConflict("accept-external", source);
    expect(result.ok).toBe(false);
    expect(session.hasVaultConflict()).toBe(true);
  });

  test("overwrite external uses fresh disk hashes", async () => {
    const source = exportFixture();
    const session = new WorkspaceSession(
      legacyStub(source) as never,
      new SaveCoordinator(legacyStub(source) as never, 0, () => {}),
      () => {},
      () => {}
    );
    await session.activateFakeVaultSession(source);
    session.markDirty();
    const scene = (await session["vaultRepository"]!.open()).fileSet.files.find((f) =>
      f.path.toString().includes("场景")
    )!;
    session.simulateTestVaultExternalWrite(scene.path.toString(), `${scene.content}\n<!-- external -->`);
    const modified = {
      ...source,
      projects: [{ ...source.projects[0], name: "本地覆盖名称" }]
    };
    const result = await session.resolveConflict("overwrite-external", modified);
    expect(result.ok).toBe(true);
    expect(session.hasVaultConflict()).toBe(false);
    expect(session.isVaultDirty()).toBe(false);
  });

  test("save local copy then accepts valid external version", async () => {
    const source = exportFixture();
    const legacy = legacyStub(source);
    let snapshots = 0;
    legacy.createSnapshot = async () => {
      snapshots += 1;
    };
    const session = new WorkspaceSession(
      legacy as never,
      new SaveCoordinator(legacy as never, 0, () => {}),
      () => {},
      () => {}
    );
    await session.activateFakeVaultSession(source);
    session.markDirty();
    const scene = (await session["vaultRepository"]!.open()).fileSet.files[0];
    session.simulateTestVaultExternalWrite(scene.path.toString(), `${scene.content}\n<!-- external -->`);
    const result = await session.resolveConflict("save-local-copy", source);
    expect(result.ok).toBe(true);
    expect(snapshots).toBe(1);
    expect(session.hasVaultConflict()).toBe(false);
  });

  test("empty directory can initialize vault", async () => {
    const source = exportFixture();
    const repo = new FakeFilesystemVaultRepository();
    const session = new WorkspaceSession(
      legacyStub(source) as never,
      new SaveCoordinator(legacyStub(source) as never, 0, () => {}),
      () => {},
      () => {}
    );
    const result = await session.initializeEmptyVault(source, repo);
    expect(result.ok).toBe(true);
    expect((await repo.open()).fileSet.manifest.content.length).toBeGreaterThan(0);
  });

  test("partial write crash can recover original content after reopen", async () => {
    const source = exportFixture();
    const repo = FakeFilesystemVaultRepository.fromFileSet(exportWorkspaceToVault(source).fileSet);
    const modified = {
      ...source,
      projects: [{ ...source.projects[0], name: "崩溃写入测试" }]
    };
    repo.failAfterWrites = 1;
    await expect(commitVaultUnitOfWork(repo, modified, {}, (await repo.open()).fileSet)).rejects.toThrow();
    const snapshot = new Map(repo["files"]);
    const recovered = await reopenFakeRepoAfterCrash(snapshot);
    const opened = await recovered.open();
    expect(opened.fileSet.files.some((f) => f.content.includes("崩溃写入测试"))).toBe(false);
  });

  test("zip extract preserves chinese paths and directory structure", async () => {
    const source = exportFixture();
    const exported = exportWorkspaceToVault(source);
    const blob = createVaultZipBlob(exported.fileSet);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const entries = extractVaultZipEntries(bytes);
    expect(entries.some((e) => e.path.includes("无声之城"))).toBe(true);
    expect(entries.some((e) => e.path === "ActCanvas.md")).toBe(true);
    const paths = entries.map((e) => e.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  test("out-of-order era and event files still import", () => {
    const source = exportFixture();
    const exported = exportWorkspaceToVault(source);
    const event = exported.fileSet.files.find((f) => f.path.toString().includes("封印"));
    const era = exported.fileSet.files.find((f) => f.path.toString().includes("白氏旧事"));
    expect(event).toBeTruthy();
    expect(era).toBeTruthy();
    const shuffled = {
      ...exported.fileSet,
      files: exported.fileSet.files.filter((f) => f !== event && f !== era).concat([event!, era!])
    };
    const parsed = parseVaultFileSet(shuffled);
    expect(parsed.errors).toEqual([]);
    const game = semanticModelToWorkspaceDocument(parsed.model).gameProjects[0];
    expect(game?.game.world.history.eras[0]?.events[0]?.title).toBe("封印");
  });

  test("semantic mutation on supported fields is detected", () => {
    const source = exportFixture();
    const exported = exportWorkspaceToVault(source);
    const parsed = parseVaultFileSet(exported.fileSet);
    const rebuilt = semanticModelToWorkspaceDocument(parsed.model);
    const mutated = {
      ...rebuilt,
      projects: [
        {
          ...rebuilt.projects[0],
          notes: [{ ...rebuilt.projects[0].notes[0], content: "突变" }]
        }
      ]
    };
    expect(compareWorkspaceSemantics(source, mutated).some((i) => i.path.includes("notes"))).toBe(true);
  });

  test("watcher ignores preserved paths", () => {
    expect(filterManagedWatchPaths([".obsidian/workspace.json", "项目/a/场景/b.md"])).toEqual([
      "项目/a/场景/b.md"
    ]);
    expect(isPreservedVaultPath("attachments/x.bin")).toBe(true);
  });

  test("active project ids round trip through manifest", () => {
    const source = exportFixture();
    const exported = exportWorkspaceToVault(source);
    const parsed = parseVaultFileSet(exported.fileSet);
    const rebuilt = semanticModelToWorkspaceDocument(parsed.model);
    expect(rebuilt.activeProjectId).toBe(source.activeProjectId);
    expect(rebuilt.activeGameProjectId).toBe(source.activeGameProjectId);
    expect(rebuilt.activeTemplateId).toBe(source.activeTemplateId);
  });
});
