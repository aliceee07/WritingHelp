/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import type { WorkspaceDocument } from "../../src/domain/types";
import { WorkspaceSession } from "../../src/bootstrap/workspace-session";
import { SaveCoordinator } from "../../src/application/save-coordinator";
import { FakeFilesystemVaultRepository } from "../../src/infrastructure/browser-fs/fake-filesystem-vault-repository";
import { BrowserVaultRepository } from "../../src/infrastructure/browser-fs/browser-vault-repository";
import { createMemoryDirectoryHandle } from "../../src/infrastructure/browser-fs/memory-directory-handle";
import { VaultPath } from "../../src/vault/model/vault-path";
import { createContentHash } from "../../src/vault/model/file-version";
import { parseVaultEntityFile } from "../../src/vault/codec/parse-vault-file";
import {
  buildExportPlan,
  commitVaultUnitOfWork,
  exportWorkspaceToVault,
  parseVaultFileSet,
  workspaceFromVaultFileSet
} from "../../src/vault";
import { partitionVaultFiles } from "../../src/vault/export/vault-merge";
import {
  buildEntityPathIndexFromFileSet,
  readPersistedEntityPathIndex,
  writePersistedEntityPathIndex
} from "../../src/vault/export/vault-entity-index";
import { VaultJournal } from "../../src/vault/repository/vault-journal";
import {
  persistVaultJournal,
  readPersistedVaultJournal,
  recoverPersistedVaultJournal
} from "../../src/vault/repository/vault-recovery-store";
import { ensureVaultRecovered } from "../../src/vault/repository/vault-unit-of-work";
import { VaultRecoveryFailedError } from "../../src/vault/repository/vault-recovery-errors";
import { collectVaultExportWarnings } from "../../src/vault/semantic/workspace-field-matrix";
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

describe("vault round 4 acceptance", () => {
  test("cross-directory managed file corruption returns parse error not preserved", async () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const scene = exported.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const archivePath = `归档/${scene.path.basename()}`;
    const repo = FakeFilesystemVaultRepository.fromFileSet(exported.fileSet);
    await writePersistedEntityPathIndex(repo, buildEntityPathIndexFromFileSet(exported.fileSet));
    repo.externalRename(scene.path.toString(), archivePath);
    repo.externalWrite(archivePath, "# broken\n", { silent: true });
    const snapshot = await repo.open();
    const { preserved } = partitionVaultFiles(snapshot.fileSet.files, {
      entityPathIndex: snapshot.fileSet.entityPathIndex
    });
    expect(preserved.some((file) => file.path.toString() === archivePath)).toBe(false);
    const parsed = workspaceFromVaultFileSet(snapshot.fileSet);
    expect(parsed.errors.some((error) => error.path === scene.path.toString())).toBe(true);
    expect(parsed.document).toBeNull();
  });

  test("recovery failure blocks workspace load via ensureVaultRecovered", async () => {
    const repo: FakeFilesystemVaultRepository = new FakeFilesystemVaultRepository();
    await persistVaultJournal(
      repo,
      [{ path: "项目/a.md", previousContent: "original\n" }],
      [{ op: "update", path: VaultPath.fromString("项目/a.md"), content: "mutated\n" }]
    );
    repo.externalWrite("项目/a.md", "mutated\n", { silent: true });
    const failCommit = repo.commit.bind(repo);
    repo.commit = async () => ({ ok: false, conflicts: [{ path: "项目/a.md", reason: "模拟恢复失败" }], written: [] });
    await expect(ensureVaultRecovered(repo)).rejects.toBeInstanceOf(VaultRecoveryFailedError);
    repo.commit = failCommit;
    expect(await readPersistedVaultJournal(repo)).not.toBeNull();
  });

  test("idempotent rollback treats missing delete target as success", async () => {
    const repo = new FakeFilesystemVaultRepository();
    const journal = new VaultJournal(repo);
    await journal.capture(["missing.md"]);
    const result = await journal.rollback();
    expect(result.ok).toBe(true);
  });

  test("rollback ok:false keeps persisted journal", async () => {
    const repo = new FakeFilesystemVaultRepository();
    repo.externalWrite("项目/a.md", "new\n", { silent: true });
    await persistVaultJournal(
      repo,
      [
        { path: "项目/a.md", previousContent: "old\n" },
        { path: "项目/b.md", previousContent: "also-old\n" }
      ],
      [{ op: "update", path: VaultPath.fromString("项目/a.md"), content: "new\n" }]
    );
    const journal = new VaultJournal(repo);
    repo.externalWrite("项目/b.md", "also-old\n", { silent: true });
    await journal.capture(["项目/a.md", "项目/b.md"]);
    const originalCommit = repo.commit.bind(repo);
    let calls = 0;
    repo.commit = async (changes) => {
      calls += 1;
      if (calls === 1) return originalCommit(changes);
      return { ok: false, conflicts: [{ path: "项目/b.md", reason: "模拟回滚失败" }], written: [] };
    };
    const rollback = await journal.rollback();
    expect(rollback.ok).toBe(false);
    expect(await readPersistedVaultJournal(repo)).not.toBeNull();
    repo.commit = originalCommit;
  });

  test("external rename then local edit saves without conflict and keeps archive path", async () => {
    const source = workspaceFixture();
    const session = new WorkspaceSession(
      legacyStub(source) as never,
      new SaveCoordinator(legacyStub(source) as never, 0, () => {}),
      () => {},
      () => {}
    );
    await session.activateFakeVaultSession(source);
    const scene = (await session["vaultRepository"]!.open()).fileSet.files.find((file) =>
      file.path.toString().includes("场景")
    )!;
    const archivePath = `归档/${scene.path.basename()}`;
    session.simulateTestVaultExternalRename(scene.path.toString(), archivePath);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await (session as unknown as { vaultSync: { refreshFromVault(): Promise<unknown> } }).vaultSync.refreshFromVault();
    session.markDirty();
    const modified = {
      ...source,
      projects: [
        {
          ...source.projects[0],
          storyBlocks: [{ ...source.projects[0].storyBlocks[0], notes: "归档路径编辑" }]
        }
      ]
    };
    session.requestVaultSave(modified);
    const flush = await session.flushVaultSave();
    expect(flush.ok).toBe(true);
    expect(session.hasVaultConflict()).toBe(false);
    const saved = session.readTestVaultFile(archivePath);
    expect(saved).toContain("归档路径编辑");
    expect(session.readTestVaultFile(scene.path.toString())).toBeNull();
    const index = await readPersistedEntityPathIndex(session["vaultRepository"]!);
    expect(Object.values(index)).toContain(archivePath);
  });

  test("browser open attaches persisted entity path index after commit", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("browser-index");
    const repo = new BrowserVaultRepository(handle);
    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    const snapshot = await repo.open();
    expect(Object.keys(snapshot.fileSet.entityPathIndex ?? {}).length).toBeGreaterThan(0);
    const persisted = await readPersistedEntityPathIndex(repo);
    expect(persisted).toEqual(snapshot.fileSet.entityPathIndex);
  });

  test("export warnings collected for aiOptimization and revision", async () => {
    const source = structuredClone(workspaceFixture());
    source.revision = 5;
    source.projects[0].storyBlocks[0].aiOptimization = {
      sourceCanvasId: "linear-1",
      sourceBlockIds: ["block-1"],
      sourceItemId: "item-1"
    };
    const warnings = collectVaultExportWarnings(source);
    expect(warnings.some((item) => item.path.includes("aiOptimization"))).toBe(true);
    expect(warnings.some((item) => item.path === "revision")).toBe(true);
  });

  test("recoverPersistedVaultJournal returns explicit states", async () => {
    const repo = new FakeFilesystemVaultRepository();
    expect(await recoverPersistedVaultJournal(repo)).toBe("none");
    repo.externalWrite("项目/x.md", "after\n", { silent: true });
    await persistVaultJournal(
      repo,
      [{ path: "项目/x.md", previousContent: "before\n" }],
      [{ op: "update", path: VaultPath.fromString("项目/x.md"), content: "after\n" }]
    );
    expect(await recoverPersistedVaultJournal(repo)).toBe("recovered");
    expect(await readPersistedVaultJournal(repo)).toBeNull();
  });
});

describe("vault export smoke matrix", () => {
  test("smoke mutations on representative leaf fields", () => {
    const base = workspaceFixture();
    const exported = buildExportPlan(base, { previousSnapshot: null });
    const mutations = [
      (doc: WorkspaceDocument) => ({ ...doc, activeProjectId: "other" }),
      (doc: WorkspaceDocument) => ({
        ...doc,
        projects: [{ ...doc.projects[0], name: "改名" }]
      }),
      (doc: WorkspaceDocument) => ({
        ...doc,
        projects: [
          {
            ...doc.projects[0],
            storyBlocks: [{ ...doc.projects[0].storyBlocks[0], summary: "新摘要" }]
          }
        ]
      })
    ];
    for (const mutate of mutations) {
      const plan = buildExportPlan(mutate(structuredClone(base)), { previousSnapshot: exported.fileSet });
      const parsed = parseVaultFileSet(plan.fileSet);
      expect(parsed.errors).toEqual([]);
    }
  });
});
