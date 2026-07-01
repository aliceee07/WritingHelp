import type { WorkspaceDocument } from "../domain/types";
import type { WorkspaceRepository } from "../persistence/indexeddb-repository";
import { SaveCoordinator } from "../application/save-coordinator";
import { VaultSaveCoordinator } from "../application/vault-save-coordinator";
import { migrateWorkspaceDocument } from "../persistence/migrations";
import { validateWorkspaceDocument } from "../domain/invariants";
import { FEATURE_FLAGS } from "./feature-flags";
import {
  authoritySourceLabel,
  persistWorkspaceMode,
  readPersistedWorkspaceMode,
  type WorkspaceAuthorityMode
} from "./workspace-mode";
import { VaultCacheRepository } from "../infrastructure/indexeddb/vault-cache-repository";
import type { VaultRepository } from "../vault/repository/vault-repository-types";
import {
  BrowserVaultRepository,
  loadVaultFromDirectoryHandle
} from "../infrastructure/browser-fs/browser-vault-repository";
import { downloadVaultZip } from "../infrastructure/browser-fs/vault-zip-exporter";
import {
  buildExportPlan,
  commitVaultUnitOfWork,
  ensureVaultRecovered,
  hashesAfterCommit,
  verifyVaultRoundTrip,
  workspaceFromVaultFileSet
} from "../vault/repository/vault-unit-of-work";
import { VaultSyncCoordinator, type VaultSyncState } from "../vault/sync/vault-sync-coordinator";
import { FakeFilesystemVaultRepository } from "../infrastructure/browser-fs/fake-filesystem-vault-repository";
import type { VaultFileSet } from "../vault/model/entity-types";
import { collectVaultExportWarnings, type VaultExportWarning } from "../vault/semantic/workspace-field-matrix";
import { VaultRecoveryFailedError } from "../vault/repository/vault-recovery-errors";

export interface ExportVaultResult {
  ok: boolean;
  message: string;
  semanticIssues: Array<{ path: string; message: string }>;
  warnings: VaultExportWarning[];
  needsConfirmation?: boolean;
  fileCount: number;
}

export interface ExportVaultOptions {
  confirmed?: boolean;
}

export interface VaultRuntimeState {
  mode: WorkspaceAuthorityMode;
  authorityLabel: string;
  sync: VaultSyncState;
  vaultDirectoryName: string | null;
  vaultAuthorityEnabled: boolean;
}

export type VaultConflictResolution = "accept-external" | "overwrite-external" | "save-local-copy";

export class WorkspaceSession {
  private mode: WorkspaceAuthorityMode = readPersistedWorkspaceMode();
  private vaultRepository: VaultRepository | null = null;
  private vaultSync: VaultSyncCoordinator | null = null;
  private vaultSaveCoordinator: VaultSaveCoordinator | null = null;
  private vaultCacheRepo: VaultCacheRepository | null = null;
  private fileHashes: Record<string, string> = {};
  private lastSnapshot: VaultFileSet | null = null;
  private syncState: VaultSyncState = {
    conflict: null,
    lastExternalMessage: null,
    invalidFiles: []
  };
  private vaultDirectoryName: string | null = null;
  private testRepository: FakeFilesystemVaultRepository | null = null;

  constructor(
    private readonly legacyRepository: WorkspaceRepository,
    private readonly legacyCoordinator: SaveCoordinator,
    private readonly onVaultStateChange: (state: VaultRuntimeState) => void,
    private readonly onVaultDocumentRefresh: (document: WorkspaceDocument) => void,
    private readonly onVaultSaveStatus?: (detail: import("../application/vault-save-coordinator").VaultSaveStatusDetail) => void
  ) {}

  getMode(): WorkspaceAuthorityMode {
    return this.mode;
  }

  getRuntimeState(): VaultRuntimeState {
    return {
      mode: this.mode,
      authorityLabel: authoritySourceLabel(
        this.mode,
        this.vaultDirectoryName ?? undefined,
        this.vaultRepository?.kind ?? (this.mode === "legacy-indexeddb" ? "indexeddb" : null)
      ),
      sync: this.syncState,
      vaultDirectoryName: this.vaultDirectoryName,
      vaultAuthorityEnabled: FEATURE_FLAGS.vaultAuthorityModeEnabled
    };
  }

  hasVaultPendingWork(): boolean {
    return Boolean(this.vaultSaveCoordinator?.hasPendingWork() || this.vaultSaveCoordinator?.isRunning());
  }

  isVaultSaveActive(): boolean {
    return this.mode === "vault" && Boolean(this.vaultSync);
  }

  async initialize(): Promise<WorkspaceDocument | null> {
    this.vaultCacheRepo = await VaultCacheRepository.open();
    if (this.mode !== "vault" || !FEATURE_FLAGS.vaultAuthorityModeEnabled) {
      this.mode = "legacy-indexeddb";
      return this.legacyRepository.load();
    }
    const handle = await this.vaultCacheRepo.loadDirectoryHandle();
    if (!handle) return this.legacyRepository.load();
    try {
      this.vaultRepository = await loadVaultFromDirectoryHandle(handle);
      this.vaultDirectoryName = handle.name;
      await ensureVaultRecovered(this.vaultRepository);
      const snapshot = await this.vaultRepository.open();
      this.lastSnapshot = snapshot.fileSet;
      this.fileHashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
      const { document, errors } = workspaceFromVaultFileSet(snapshot.fileSet);
      if (errors.length || !document) return this.legacyRepository.load();
      this.startVaultSync(migrateWorkspaceDocument(document), snapshot.fileSet, snapshot.pathsOnDisk);
      return migrateWorkspaceDocument(document);
    } catch (error) {
      if (error instanceof VaultRecoveryFailedError) {
        return null;
      }
      return this.legacyRepository.load();
    }
  }

  markDirty(): void {
    this.vaultSync?.setLocalDirty(true);
  }

  requestVaultSave(document: WorkspaceDocument): number {
    if (!this.vaultSaveCoordinator) {
      this.ensureVaultSaveCoordinator();
    }
    this.markDirty();
    return this.vaultSaveCoordinator!.request(document);
  }

  async flushVaultSave(): Promise<{ ok: boolean; revision: number }> {
    if (!this.vaultSaveCoordinator) return { ok: true, revision: 0 };
    return this.vaultSaveCoordinator.flush();
  }

  async saveLegacy(document: WorkspaceDocument): Promise<{ ok: boolean; revision: number }> {
    const revision = this.legacyCoordinator.request(document);
    await this.legacyCoordinator.flush();
    return { ok: true, revision };
  }

  async exportLegacyWorkspaceToVault(
    document: WorkspaceDocument,
    options: ExportVaultOptions = {}
  ): Promise<ExportVaultResult> {
    const warnings = collectVaultExportWarnings(document);
    if (warnings.length && !options.confirmed) {
      return {
        ok: false,
        needsConfirmation: true,
        message: "导出前请确认以下字段不会写入 Vault",
        semanticIssues: [],
        warnings,
        fileCount: 0
      };
    }

    await this.legacyRepository.createSnapshot(document, "导出 Vault 前恢复点");
    const plan = buildExportPlan(document, { previousSnapshot: null });
    const semanticIssues = verifyVaultRoundTrip(document, plan.fileSet);
    if (semanticIssues.length) {
      return { ok: false, message: "语义校验失败，未写入 Vault", semanticIssues, warnings, fileCount: 0 };
    }

    if (FEATURE_FLAGS.browserVaultDirectoryWrite && this.vaultRepository?.kind === "browser-fs") {
      const result = await commitVaultUnitOfWork(this.vaultRepository, document, {}, null);
      if (!result.result.ok) {
        return {
          ok: false,
          message: "写入 Vault 目录失败",
          semanticIssues: result.result.conflicts.map((item) => ({ path: item.path, message: item.reason })),
          warnings,
          fileCount: 0
        };
      }
    } else if (this.testRepository) {
      const result = await commitVaultUnitOfWork(this.testRepository, document, {}, null);
      if (!result.result.ok) {
        return { ok: false, message: "测试 Vault 写入失败", semanticIssues: [], warnings, fileCount: 0 };
      }
    } else {
      downloadVaultZip(plan.fileSet);
    }

    const verifyRepo = this.vaultRepository ?? this.testRepository;
    const snapshot = verifyRepo
      ? (await verifyRepo.open()).fileSet
      : plan.fileSet;
    const verify = workspaceFromVaultFileSet(snapshot);
    if (verify.errors.length) {
      return { ok: false, message: "重新读取后解析失败", semanticIssues: verify.errors, warnings, fileCount: 0 };
    }
    const roundTripIssues = verifyVaultRoundTrip(document, snapshot);
    if (roundTripIssues.length) {
      return { ok: false, message: "重新读取后语义不一致", semanticIssues: roundTripIssues, warnings, fileCount: 0 };
    }
    return {
      ok: true,
      message: warnings.length ? "Vault 导出成功（部分字段已排除，见 warnings）" : "Vault 导出成功",
      semanticIssues: [],
      warnings,
      fileCount: snapshot.files.length + snapshot.canvasFiles.length + 1
    };
  }

  /**
   * Initialize an empty vault directory with the current workspace document.
   */
  async initializeEmptyVault(
    document: WorkspaceDocument,
    repository: VaultRepository
  ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }> {
    await ensureVaultRecovered(repository);
    const snapshot = await repository.open();
    const hasExistingVault = snapshot.fileSet.manifest.content.trim().length > 0;
    if (hasExistingVault) {
      return { ok: false, message: "目录已包含 Vault，请使用“打开已有 Vault”" };
    }
    const writeResult = await commitVaultUnitOfWork(repository, document, {}, snapshot.fileSet, {
      pathsOnDisk: snapshot.pathsOnDisk
    });
    if (!writeResult.result.ok) {
      return { ok: false, message: "初始写入 Vault 失败" };
    }
    const rewritten = await repository.open();
    const reparsed = workspaceFromVaultFileSet(rewritten.fileSet);
    if (reparsed.errors.length || !reparsed.document) {
      return { ok: false, message: "写入后解析失败" };
    }
    const targetDocument = migrateWorkspaceDocument(reparsed.document);
    return { ok: true, message: "空目录 Vault 初始化成功", document: targetDocument };
  }

  /**
   * Open an existing vault as an independent workspace without forcing IndexedDB semantic equality.
   */
  async openExistingVault(
    repository: VaultRepository
  ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }> {
    await ensureVaultRecovered(repository);
    const snapshot = await repository.open();
    const hasExistingVault = snapshot.fileSet.manifest.content.trim().length > 0;
    if (!hasExistingVault) {
      return { ok: false, message: "目录为空，请使用“初始化 Vault”" };
    }
    const parsed = workspaceFromVaultFileSet(snapshot.fileSet);
    if (parsed.errors.length || !parsed.document) {
      return { ok: false, message: parsed.errors.map((item) => item.message).join("；") };
    }
    const targetDocument = migrateWorkspaceDocument(parsed.document);
    const validation = validateWorkspaceDocument(targetDocument);
    if (!validation.valid) {
      return { ok: false, message: validation.issues.map((item) => item.message).join("；") };
    }
    return { ok: true, message: "已打开已有 Vault", document: targetDocument };
  }

  /**
   * Transactional vault authority activation. Persists mode/handle only after full validation.
   */
  async activateVaultAuthority(
    document: WorkspaceDocument,
    repository?: VaultRepository
  ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }> {
    if (!FEATURE_FLAGS.vaultAuthorityModeEnabled) {
      return { ok: false, message: "Vault 权威模式尚未开放，请使用实验性导出" };
    }
    if (repository?.kind === "memory" || repository?.kind === "fake-fs") {
      return { ok: false, message: "测试适配器不能作为生产 Vault 权威源" };
    }

    let repo = repository ?? null;
    let directoryName: string | null = null;
    let directoryHandle: FileSystemDirectoryHandle | null = null;

    if (!repo) {
      if (!FEATURE_FLAGS.browserVaultDirectoryWrite) {
        return { ok: false, message: "当前环境不支持目录写入" };
      }
      const picked = await BrowserVaultRepository.pickDirectory();
      repo = picked;
      directoryName = picked.getDirectoryName();
      directoryHandle = picked.getRootHandle();
    } else if (repo.kind === "browser-fs") {
      directoryName = (repo as BrowserVaultRepository).getDirectoryName();
      directoryHandle = (repo as BrowserVaultRepository).getRootHandle();
    }

    const snapshot = await repo.open();
    const hasExistingVault = snapshot.fileSet.manifest.content.trim().length > 0;
    const opened = hasExistingVault
      ? await this.openExistingVault(repo)
      : await this.initializeEmptyVault(document, repo);
    if (!opened.ok || !opened.document) {
      return { ok: false, message: opened.message };
    }
    const targetDocument = opened.document;
    const finalSnapshot = await repo.open();
    this.vaultRepository = repo;
    this.vaultDirectoryName = directoryName;
    this.lastSnapshot = finalSnapshot.fileSet;
    this.fileHashes = hashesAfterCommit(finalSnapshot.fileSet, finalSnapshot.pathsOnDisk);
    this.mode = "vault";
    persistWorkspaceMode("vault");
    if (this.vaultCacheRepo && directoryHandle) {
      await this.vaultCacheRepo.saveDirectoryHandle(directoryHandle);
      await this.vaultCacheRepo.saveCache({
        vaultId: buildExportPlan(targetDocument, { previousSnapshot: finalSnapshot.fileSet }).vaultId,
        document: structuredClone(targetDocument),
        fileHashes: this.fileHashes,
        updatedAt: new Date().toISOString()
      });
    }
    this.startVaultSync(targetDocument, finalSnapshot.fileSet, finalSnapshot.pathsOnDisk);
    this.emitState();
    return { ok: true, message: `已激活 Vault 权威模式：${directoryName ?? "目录"}`, document: targetDocument };
  }

  async switchToLegacyMode(): Promise<WorkspaceDocument | null> {
    this.vaultSync?.stop();
    this.vaultSync = null;
    this.vaultSaveCoordinator = null;
    this.vaultRepository = null;
    this.vaultDirectoryName = null;
    this.mode = "legacy-indexeddb";
    persistWorkspaceMode("legacy-indexeddb");
    const legacy = await this.legacyRepository.load();
    this.emitState();
    if (legacy) this.onVaultDocumentRefresh(migrateWorkspaceDocument(legacy));
    return legacy ? migrateWorkspaceDocument(legacy) : null;
  }

  async resolveConflict(
    resolution: VaultConflictResolution,
    localDocument: WorkspaceDocument
  ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }> {
    if (!this.vaultRepository || !this.vaultSync) {
      return { ok: false, message: "无活动 Vault 会话" };
    }
    if (resolution === "accept-external") {
      const refreshed = await this.vaultSync.refreshFromVault();
      if (!refreshed) {
        return { ok: false, message: "无法接受外部版本：文件非法或解析失败" };
      }
      this.syncVaultSnapshotFromCoordinator();
      this.onVaultDocumentRefresh(refreshed);
      return { ok: true, message: "已接受外部版本", document: refreshed };
    }
    if (resolution === "overwrite-external") {
      const outcome = await this.vaultSync.save(localDocument, null, { overwriteExternal: true });
      if (!outcome.ok) return { ok: false, message: "覆盖外部失败" };
      this.syncVaultSnapshotFromCoordinator();
      return { ok: true, message: "已用本地版本覆盖外部", document: outcome.document };
    }
    const copyName = `conflict-copy-${new Date().toISOString().replace(/[:.]/g, "-")}`;
    await this.legacyRepository.createSnapshot(localDocument, `Vault 冲突本地副本 ${copyName}`);
    const refreshed = await this.vaultSync.refreshFromVault();
    if (!refreshed) {
      return { ok: false, message: "本地副本已保存，但无法接受有效外部版本" };
    }
    this.syncVaultSnapshotFromCoordinator();
    this.onVaultDocumentRefresh(refreshed);
    return { ok: true, message: "已保存本地冲突副本并接受外部版本", document: refreshed };
  }

  async recoverFromVaultAfterCacheClear(): Promise<WorkspaceDocument | null> {
    if (!this.vaultRepository) return null;
    await this.vaultCacheRepo?.clearCache();
    return this.vaultSync?.refreshFromVault() ?? null;
  }

  /** Test-only: inject fake filesystem repository (never becomes production authority). */
  setTestRepository(repo: FakeFilesystemVaultRepository): void {
    this.testRepository = repo;
  }

  /**
   * E2E/test hook: activate in-memory fake-fs vault session without persisting production authority.
   */
  async activateFakeVaultSession(
    document: WorkspaceDocument,
    fileSet?: VaultFileSet | null
  ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }> {
    const repo = fileSet ? FakeFilesystemVaultRepository.fromFileSet(fileSet) : new FakeFilesystemVaultRepository();
    await ensureVaultRecovered(repo);
    const opened = fileSet
      ? await this.openExistingVault(repo)
      : await this.initializeEmptyVault(document, repo);
    if (!opened.ok || !opened.document) {
      return { ok: false, message: opened.message };
    }
    const snapshot = await repo.open();
    const targetDocument = opened.document;
    this.vaultRepository = repo;
    this.vaultDirectoryName = "fake-fs-test";
    this.lastSnapshot = snapshot.fileSet;
    this.fileHashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
    this.mode = "vault";
    this.startVaultSync(targetDocument, snapshot.fileSet, snapshot.pathsOnDisk);
    this.emitState();
    return { ok: true, message: "已激活测试 Vault 会话", document: targetDocument };
  }

  simulateTestVaultExternalWrite(path: string, content: string): void {
    if (this.vaultRepository instanceof FakeFilesystemVaultRepository) {
      this.vaultRepository.externalWrite(path, content);
    }
  }

  readTestVaultFile(path: string): string | null {
    if (this.vaultRepository instanceof FakeFilesystemVaultRepository) {
      return this.vaultRepository.getFileBytes(path);
    }
    return null;
  }

  isVaultDirty(): boolean {
    return Boolean(this.vaultSync?.isLocalDirty());
  }

  hasVaultConflict(): boolean {
    return Boolean(this.syncState.conflict?.conflicts?.length);
  }

  private ensureVaultSaveCoordinator(): void {
    if (this.vaultSaveCoordinator) return;
    this.vaultSaveCoordinator = new VaultSaveCoordinator(
      async (document) => this.persistVaultDocument(document),
      0,
      (detail) => this.onVaultSaveStatus?.(detail)
    );
  }

  simulateTestVaultExternalRename(from: string, to: string): void {
    if (this.vaultRepository instanceof FakeFilesystemVaultRepository) {
      this.vaultRepository.externalRename(from, to);
    }
  }

  private async persistVaultDocument(document: WorkspaceDocument): Promise<{ ok: boolean; revision: number }> {
    if (!this.vaultSync || !this.vaultRepository) {
      return { ok: false, revision: Number(document.revision || 0) };
    }
    const outcome = await this.vaultSync.save(document, null);
    if (!outcome.ok) return { ok: false, revision: Number(document.revision || 0) };
    this.syncVaultSnapshotFromCoordinator();
    const snapshotState = this.vaultSync.getSnapshotState();
    if (this.vaultCacheRepo) {
      await this.vaultCacheRepo.saveCache({
        vaultId: buildExportPlan(document, { previousSnapshot: snapshotState.lastSnapshot }).vaultId,
        document: structuredClone(document),
        fileHashes: snapshotState.fileHashes,
        updatedAt: new Date().toISOString()
      });
    }
    return { ok: true, revision: Number(document.revision || 0) };
  }

  private syncVaultSnapshotFromCoordinator(): void {
    if (!this.vaultSync) return;
    const state = this.vaultSync.getSnapshotState();
    this.fileHashes = state.fileHashes;
    this.lastSnapshot = state.lastSnapshot;
  }

  private startVaultSync(
    document: WorkspaceDocument | null,
    snapshot: VaultFileSet,
    pathsOnDisk?: Set<string>
  ): void {
    if (!this.vaultRepository) return;
    this.vaultSync?.stop();
    this.lastSnapshot = snapshot;
    this.fileHashes = hashesAfterCommit(snapshot, pathsOnDisk);
    this.vaultSync = new VaultSyncCoordinator(this.vaultRepository, (state, refreshed) => {
      this.syncState = state;
      this.syncVaultSnapshotFromCoordinator();
      this.emitState();
      if (refreshed) this.onVaultDocumentRefresh(refreshed);
    });
    this.vaultSync.start(document, this.fileHashes, snapshot, pathsOnDisk);
    this.ensureVaultSaveCoordinator();
  }

  private emitState(): void {
    this.onVaultStateChange(this.getRuntimeState());
  }
}
