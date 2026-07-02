/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("../../src/bootstrap/feature-flags", () => ({
  FEATURE_FLAGS: {
    vaultAuthorityModeEnabled: true,
    browserVaultDirectoryWrite: true
  }
}));

import type { WorkspaceDocument } from "../../src/domain/types";
import { SaveCoordinator } from "../../src/application/save-coordinator";
import { exportWorkspaceToVault } from "../../src/vault";
import {
  BrowserVaultRepository,
  connectBrowserVaultRepository,
  loadVaultFromDirectoryHandle
} from "../../src/infrastructure/browser-fs/browser-vault-repository";
import {
  createMemoryDirectoryHandle,
  setMemoryDirectoryPermissionState,
  writeMemoryDirectoryFile
} from "../../src/infrastructure/browser-fs/memory-directory-handle";
import { WorkspaceSession } from "../../src/bootstrap/workspace-session";
import * as vaultDirectoryPermission from "../../src/infrastructure/browser-fs/vault-directory-permission";
import { VaultCacheRepository } from "../../src/infrastructure/indexeddb/vault-cache-repository";
import { persistWorkspaceMode } from "../../src/bootstrap/workspace-mode";
import { VaultRecoveryFailedError } from "../../src/vault/repository/vault-recovery-errors";
import * as vaultUnitOfWork from "../../src/vault/repository/vault-unit-of-work";

function workspaceFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "测试作品",
        logline: "简介",
        storyBlocks: [
          {
            id: "block-1",
            title: "节点",
            summary: "摘要",
            characters: [],
            emotion: 0,
            theory: "未标记",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "canvas-1",
            name: "主线",
            type: "linear",
            acts: [{ title: "建置", subtitle: "", description: "", color: "#111", capacity: 4 }],
            placements: [{ id: "placement-1", blockId: "block-1", act: 0, order: 0 }],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "canvas-1",
        characters: [],
        notes: [],
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ],
    activeGameProjectId: null,
    gameProjects: [],
    templates: []
  };
}

function createLegacyMock(overrides: Partial<{
  load: () => Promise<WorkspaceDocument | null>;
  save: (doc: WorkspaceDocument) => Promise<void>;
  reset: () => Promise<void>;
  createSnapshot: () => Promise<void>;
}> = {}) {
  const saves: WorkspaceDocument[] = [];
  let resetCalled = false;
  let snapshotCalled = false;
  const legacy = {
    async load() {
      return overrides.load ? overrides.load() : workspaceFixture();
    },
    async save(document: WorkspaceDocument) {
      saves.push(document);
      if (overrides.save) await overrides.save(document);
    },
    async reset() {
      resetCalled = true;
      if (overrides.reset) await overrides.reset();
    },
    async createSnapshot() {
      snapshotCalled = true;
      if (overrides.createSnapshot) await overrides.createSnapshot();
    },
    async listSnapshots() {
      return [];
    },
    saves,
    get resetCalled() {
      return resetCalled;
    },
    get snapshotCalled() {
      return snapshotCalled;
    }
  };
  return legacy;
}

function stubWorkspaceLocalStorage() {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    }
  });
  return storage;
}

function createSession(legacy = createLegacyMock()) {
  const coordinator = new SaveCoordinator(legacy as never, 0, () => {});
  const session = new WorkspaceSession(legacy as never, coordinator, () => {}, () => {});
  return { session, legacy, coordinator };
}

async function seedMemoryVault(handle: FileSystemDirectoryHandle, document = workspaceFixture()) {
  const exported = exportWorkspaceToVault(document);
  await writeMemoryDirectoryFile(handle, "ActCanvas.md", exported.fileSet.manifest.content);
  for (const file of [...exported.fileSet.files, ...exported.fileSet.canvasFiles]) {
    await writeMemoryDirectoryFile(handle, file.path.toString(), file.content);
  }
}

function mockVaultCacheRepo(options: {
  handle?: FileSystemDirectoryHandle | null;
  cache?: { document: WorkspaceDocument; vaultId: string; fileHashes: Record<string, string> } | null;
  saveCache?: () => Promise<void>;
  saveDirectoryHandle?: () => Promise<void>;
}) {
  const repo = {
    async loadDirectoryHandle() {
      return options.handle ?? null;
    },
    async loadCache() {
      if (!options.cache) return null;
      return {
        vaultId: options.cache.vaultId,
        document: structuredClone(options.cache.document),
        fileHashes: { ...options.cache.fileHashes },
        updatedAt: new Date().toISOString()
      };
    },
    async saveCache() {
      await options.saveCache?.();
    },
    async saveDirectoryHandle() {
      await options.saveDirectoryHandle?.();
    },
    async clearCache() {},
    async clearDirectoryHandle() {}
  };
  vi.spyOn(VaultCacheRepository, "open").mockResolvedValue(repo as never);
  return repo;
}

describe("Vault blocked reconnect flow", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    persistWorkspaceMode("legacy-indexeddb");
  });

  test("1 no handle and no cache stays save-blocked without legacy writes", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    mockVaultCacheRepo({ handle: null, cache: null });

    const { session, legacy } = createSession();
    const document = await session.initialize();

    expect(document).toBeNull();
    expect(session.getConnectionState()).toBe("reconnect-required");
    expect(session.getConnectionIssue()).toBe("handle-missing");
    session.recordBlockedSave(workspaceFixture());
    await session.flushVaultSave();
    expect(legacy.saves).toHaveLength(0);
  });

  test("2 recovery failure does not fall back to legacy", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("recovery-vault", "granted");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({ handle });
    vi.spyOn(vaultUnitOfWork, "ensureVaultRecovered").mockRejectedValueOnce(new VaultRecoveryFailedError());

    const { session, legacy } = createSession();
    await session.initialize();

    expect(session.getConnectionIssue()).toBe("recovery-failed");
    expect(session.isSaveBlocked()).toBe(true);
    expect(legacy.saves).toHaveLength(0);
  });

  test("3 queryPermission throw keeps cache readable and blocks save without request", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("query-throw", "granted");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({
      handle,
      cache: { document: workspaceFixture(), vaultId: "v1", fileHashes: {} }
    });
    vi.spyOn(vaultDirectoryPermission, "safeQueryVaultDirectoryPermission").mockResolvedValueOnce({
      ok: false,
      error: new Error("query failed")
    });
    const requestSpy = vi.spyOn(vaultDirectoryPermission, "safeRequestVaultDirectoryPermission");

    const { session, legacy } = createSession();
    const document = await session.initialize();

    expect(document).not.toBeNull();
    expect(session.getConnectionIssue()).toBe("repository-error");
    expect(requestSpy).not.toHaveBeenCalled();
    session.recordBlockedSave(workspaceFixture());
    await session.flushVaultSave();
    expect(legacy.saves).toHaveLength(0);
  });

  test("4 requestPermission throw keeps blocked and dirty", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("request-throw", "prompt");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({ handle });

    const { session } = createSession();
    await session.initialize();
    session.recordBlockedSave({ ...workspaceFixture(), projects: [{ ...workspaceFixture().projects[0], name: "脏数据" }] });
    expect(session.hasBlockedPendingChanges()).toBe(true);

    vi.spyOn(vaultDirectoryPermission, "safeRequestVaultDirectoryPermission").mockResolvedValueOnce({
      ok: false,
      error: new Error("request failed")
    });
    const result = await session.reconnectVaultAuthority();
    expect(result.ok).toBe(false);
    expect(session.hasBlockedPendingChanges()).toBe(true);
  });

  test("5 blocked save sets hasPendingChanges via reconnect dirty", () => {
    const { session } = createSession();
    session.simulateReconnectRequiredForTest("blocked", "permission-required");
    session.recordBlockedSave(workspaceFixture());
    expect(session.hasBlockedPendingChanges()).toBe(true);
  });

  test("6 failed reconnect does not clear dirty", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("denied", "denied");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({ handle });

    const { session } = createSession();
    await session.initialize();
    session.recordBlockedSave(workspaceFixture());
    const result = await session.reconnectVaultAuthority();
    expect(result.ok).toBe(false);
    expect(session.hasBlockedPendingChanges()).toBe(true);
  });

  test("7 successful reconnect clears dirty", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("reconnect", "prompt");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({ handle });

    const { session } = createSession();
    await session.initialize();
    session.recordBlockedSave(workspaceFixture());
    const result = await session.reconnectVaultAuthority();
    expect(result.ok).toBe(true);
    expect(session.hasBlockedPendingChanges()).toBe(false);
  });

  test("8 blocked state rejects legacy reset and snapshot", () => {
    const { session } = createSession();
    session.simulateReconnectRequiredForTest("blocked", "permission-required");
    expect(() => session.assertLegacyStorageWritable()).toThrow(/阻断/);
  });

  test("9 invalid vault is not labeled as permission-required", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("invalid", "granted");
    await writeMemoryDirectoryFile(handle, "ActCanvas.md", "not-a-valid-vault");
    mockVaultCacheRepo({ handle });

    const { session } = createSession();
    await session.initialize();

    expect(session.getConnectionIssue()).toBe("invalid-vault");
    expect(session.getRuntimeState().blockedActionLabel).toBe("重试读取");
    expect(session.getRuntimeState().blockedActionLabel).not.toBe("重新授权");
  });

  test("10 missing handle can reconnect by picking and validating existing vault", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("picked", "granted");
    await seedMemoryVault(handle);
    const repo = await connectBrowserVaultRepository(handle);
    mockVaultCacheRepo({ handle: null });
    vi.spyOn(BrowserVaultRepository, "pickDirectory").mockResolvedValue(repo);

    const { session } = createSession();
    session.simulateReconnectRequiredForTest("lost", "handle-missing");
    const result = await session.reconnectVaultAuthority();
    expect(result.ok).toBe(true);
    expect(session.getConnectionState()).toBe("connected");
  });

  test("11 canceled directory picker keeps handle-missing blocked state and dirty edits", async () => {
    const { session } = createSession();
    session.simulateReconnectRequiredForTest("lost", "handle-missing");
    session.recordBlockedSave(workspaceFixture());
    const canceled = Object.assign(new Error("picker canceled"), { name: "AbortError" });
    vi.spyOn(BrowserVaultRepository, "pickDirectory").mockRejectedValueOnce(canceled);

    const result = await session.reconnectVaultAuthority();

    expect(result.ok).toBe(false);
    expect(session.getConnectionIssue()).toBe("handle-missing");
    expect(session.hasBlockedPendingChanges()).toBe(true);
  });

  test("12 cache persistence failure never exposes a connected save path or clears dirty", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("cache-failure", "prompt");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({
      handle,
      saveCache: async () => {
        throw new Error("cache write failed");
      }
    });

    const { session } = createSession();
    await session.initialize();
    session.recordBlockedSave(workspaceFixture());

    const result = await session.reconnectVaultAuthority();

    expect(result.ok).toBe(false);
    expect(session.getConnectionState()).toBe("reconnect-required");
    expect(session.getConnectionIssue()).toBe("repository-error");
    expect(session.isVaultSaveActive()).toBe(false);
    expect(session.hasBlockedPendingChanges()).toBe(true);
  });

  test("13 direct legacy save is rejected while Vault is blocked", async () => {
    const { session, legacy } = createSession();
    session.simulateReconnectRequiredForTest("blocked", "permission-required");

    await expect(session.saveLegacy(workspaceFixture())).rejects.toThrow(/阻断/);
    expect(legacy.saves).toHaveLength(0);
  });

  test("14 invalid IndexedDB workspace cannot clear blocked state or dirty edits", async () => {
    const source = workspaceFixture();
    const invalidLegacy = {
      ...source,
      projects: [
        {
          ...source.projects[0],
          storyBlocks: [source.projects[0].storyBlocks[0], { ...source.projects[0].storyBlocks[0] }]
        }
      ]
    };
    const { session } = createSession(createLegacyMock({ load: async () => invalidLegacy }));
    session.simulateReconnectRequiredForTest("blocked", "permission-required");
    session.recordBlockedSave(workspaceFixture());

    await expect(session.switchToLegacyMode()).rejects.toThrow(/校验失败/);
    expect(session.getConnectionState()).toBe("reconnect-required");
    expect(session.getMode()).toBe("vault");
    expect(session.hasBlockedPendingChanges()).toBe(true);
  });

  test("granted permission restores vault on startup", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("my-vault", "granted");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({ handle });

    const { session, legacy } = createSession();
    const document = await session.initialize();

    expect(document).not.toBeNull();
    expect(session.getConnectionState()).toBe("connected");
    expect(session.isVaultSaveActive()).toBe(true);
    expect(legacy.saves).toHaveLength(0);
  });

  test("prompt on startup does not call requestPermission", async () => {
    stubWorkspaceLocalStorage();
    persistWorkspaceMode("vault");
    const handle = createMemoryDirectoryHandle("prompt-vault", "prompt");
    await seedMemoryVault(handle);
    mockVaultCacheRepo({
      handle,
      cache: {
        document: workspaceFixture(),
        vaultId: "vault-test",
        fileHashes: {}
      }
    });

    const requestSpy = vi.spyOn(vaultDirectoryPermission, "safeRequestVaultDirectoryPermission");

    const { session, legacy } = createSession();
    await session.initialize();

    expect(requestSpy).not.toHaveBeenCalled();
    expect(session.getConnectionState()).toBe("reconnect-required");
    expect(session.getConnectionIssue()).toBe("permission-required");
    expect(legacy.saves).toHaveLength(0);
  });
});

describe("Vault directory permission helpers", () => {
  test("query and request permission use handle capability", async () => {
    const handle = createMemoryDirectoryHandle("perm", "prompt");
    expect(await vaultDirectoryPermission.queryVaultDirectoryPermission(handle)).toBe("prompt");
    expect(await vaultDirectoryPermission.requestVaultDirectoryPermission(handle)).toBe("granted");
    expect(await vaultDirectoryPermission.queryVaultDirectoryPermission(handle)).toBe("granted");
  });

  test("safe query captures thrown errors", async () => {
    const handle = createMemoryDirectoryHandle("throw-query", "granted");
    vi.spyOn(handle as never, "queryPermission").mockRejectedValueOnce(new Error("boom"));
    const result = await vaultDirectoryPermission.safeQueryVaultDirectoryPermission(handle);
    expect(result.ok).toBe(false);
  });

  test("safe request captures thrown errors", async () => {
    const handle = createMemoryDirectoryHandle("throw-request", "prompt");
    vi.spyOn(handle as never, "requestPermission").mockRejectedValueOnce(new Error("boom"));
    const result = await vaultDirectoryPermission.safeRequestVaultDirectoryPermission(handle);
    expect(result.ok).toBe(false);
  });

  test("loadVaultFromDirectoryHandle uses requestPermission", async () => {
    const handle = createMemoryDirectoryHandle("load", "prompt");
    await seedMemoryVault(handle);
    const repo = await loadVaultFromDirectoryHandle(handle);
    expect(repo.getDirectoryName()).toBe("load");
  });

  test("connectBrowserVaultRepository does not request permission", async () => {
    const handle = createMemoryDirectoryHandle("connect", "prompt");
    await seedMemoryVault(handle);
    const requestSpy = vi.spyOn(handle as never, "requestPermission");
    const repo = await connectBrowserVaultRepository(handle);
    expect(requestSpy).not.toHaveBeenCalled();
    expect(repo.getDirectoryName()).toBe("connect");
  });

  test("denied handle stays denied on request", async () => {
    const handle = createMemoryDirectoryHandle("deny", "denied");
    setMemoryDirectoryPermissionState(handle, "denied");
    expect(await vaultDirectoryPermission.requestVaultDirectoryPermission(handle)).toBe("denied");
  });
});
