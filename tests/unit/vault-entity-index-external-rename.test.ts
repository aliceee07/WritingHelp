/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import { BrowserVaultRepository } from "../../src/infrastructure/browser-fs/browser-vault-repository";
import {
  createMemoryDirectoryHandle,
  moveMemoryDirectoryFile,
  writeMemoryDirectoryFile
} from "../../src/infrastructure/browser-fs/memory-directory-handle";
import { parseVaultEntityFile } from "../../src/vault/codec/parse-vault-file";
import { readPersistedEntityPathIndex } from "../../src/vault/export/vault-entity-index";
import { VaultSyncCoordinator } from "../../src/vault/sync/vault-sync-coordinator";
import {
  commitVaultUnitOfWork,
  hashesAfterCommit,
  workspaceFromVaultFileSet
} from "../../src/vault/repository/vault-unit-of-work";
import { workspaceFixture } from "./fixtures/vault-round2-fixture";

describe("vault entity index external rename (browser-fs)", () => {
  test("reconciled rename persists after refresh and corrupt new path blocks load", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("browser-rename");
    const repo = new BrowserVaultRepository(handle);
    const init = await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    expect(init.result.ok).toBe(true);

    const before = await repo.open();
    const scene = before.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const originalPath = scene.path.toString();
    const archivePath = `归档/${scene.path.basename()}`;

    await moveMemoryDirectoryFile(handle, originalPath, archivePath);

    const opened = await repo.open();
    expect(Object.values(opened.fileSet.entityPathIndex ?? {})).toContain(archivePath);
    expect(opened.fileSet.entityPathOwnershipErrors).toBeUndefined();

    const coordinator = new VaultSyncCoordinator(repo, () => {});
    coordinator.start(null, hashesAfterCommit(opened.fileSet, opened.pathsOnDisk), opened.fileSet, opened.pathsOnDisk);
    const refreshed = await coordinator.refreshFromVault();
    expect(refreshed).not.toBeNull();

    const persisted = await readPersistedEntityPathIndex(repo);
    expect(Object.values(persisted)).toContain(archivePath);
    expect(persisted).toEqual(opened.fileSet.entityPathIndex);

    await writeMemoryDirectoryFile(handle, archivePath, "# broken\n");
    const corrupted = await repo.open();
    const parsed = workspaceFromVaultFileSet(corrupted.fileSet);
    expect(parsed.document).toBeNull();
    expect(parsed.errors.some((error) => error.path === archivePath)).toBe(true);
  });

  test("unresolved stale index blocks load when moved file is corrupted before reconcile", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("browser-unresolved");
    const repo = new BrowserVaultRepository(handle);
    const init = await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    expect(init.result.ok).toBe(true);

    const before = await repo.open();
    const scene = before.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const originalPath = scene.path.toString();
    const archivePath = `归档/${scene.path.basename()}`;

    await moveMemoryDirectoryFile(handle, originalPath, archivePath);
    await writeMemoryDirectoryFile(handle, archivePath, "# broken\n");

    const snapshot = await repo.open();
    expect(snapshot.fileSet.entityPathOwnershipErrors?.length).toBeGreaterThan(0);
    expect(snapshot.fileSet.entityPathOwnershipErrors?.some((item) => item.path === originalPath)).toBe(true);

    const parsed = workspaceFromVaultFileSet(snapshot.fileSet);
    expect(parsed.document).toBeNull();
    expect(parsed.errors.some((error) => error.path === originalPath)).toBe(true);
    expect(parsed.errors.some((error) => error.message.includes("找不到同 ID 文件"))).toBe(true);

    const persisted = await readPersistedEntityPathIndex(repo);
    expect(Object.values(persisted)).toContain(originalPath);
    expect(Object.values(persisted)).not.toContain(archivePath);
  });
});
