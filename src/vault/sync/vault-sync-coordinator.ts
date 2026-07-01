import type { WorkspaceDocument } from "../../domain/types";
import type { VaultFileSet } from "../model/entity-types";
import type { VaultRepository, VaultWatchEvent } from "../repository/vault-repository-types";
import { filterManagedWatchPaths } from "../export/vault-managed-paths";
import { buildPathIndexFromFileSet } from "../export/vault-path-index";
import { resolveExternalChange } from "./external-change";
import { createConflictState, hasActiveConflicts, type VaultConflictState } from "./conflict";
import { persistReconciledEntityPathIndex } from "../export/vault-entity-index";
import {
  commitVaultUnitOfWork,
  hashesAfterCommit,
  workspaceFromVaultFileSet
} from "../repository/vault-unit-of-work";

export interface VaultSyncState {
  conflict: VaultConflictState | null;
  lastExternalMessage: string | null;
  invalidFiles: Array<{ path: string; message: string; line?: number }>;
}

export interface VaultSyncSnapshotState {
  fileHashes: Record<string, string>;
  lastSnapshot: VaultFileSet | null;
  pathsOnDisk: Set<string> | undefined;
}

export class VaultSyncCoordinator {
  private unwatch: (() => void) | null = null;
  private state: VaultSyncState = {
    conflict: null,
    lastExternalMessage: null,
    invalidFiles: []
  };
  private fileHashes: Record<string, string> = {};
  private lastSnapshot: VaultFileSet | null = null;
  private pathsOnDisk: Set<string> | undefined;
  private hasLocalDirty = false;
  private lastValidDocument: WorkspaceDocument | null = null;

  constructor(
    private readonly repository: VaultRepository,
    private readonly onStateChange: (state: VaultSyncState, document: WorkspaceDocument | null) => void
  ) {}

  start(
    lastDocument: WorkspaceDocument | null,
    fileHashes: Record<string, string>,
    snapshot: VaultFileSet,
    pathsOnDisk?: Set<string>
  ): void {
    this.lastValidDocument = lastDocument;
    this.fileHashes = fileHashes;
    this.lastSnapshot = snapshot;
    this.pathsOnDisk = pathsOnDisk;
    if (this.repository.watch) {
      this.unwatch = this.repository.watch((event) => void this.handleWatchEvent(event));
    }
  }

  stop(): void {
    this.unwatch?.();
    this.unwatch = null;
  }

  setLocalDirty(dirty: boolean): void {
    this.hasLocalDirty = dirty;
  }

  isLocalDirty(): boolean {
    return this.hasLocalDirty;
  }

  getState(): VaultSyncState {
    return this.state;
  }

  clearConflict(): void {
    this.state = { conflict: null, lastExternalMessage: null, invalidFiles: [] };
    this.onStateChange(this.state, this.lastValidDocument);
  }

  getSnapshotState(): VaultSyncSnapshotState {
    return {
      fileHashes: this.fileHashes,
      lastSnapshot: this.lastSnapshot,
      pathsOnDisk: this.pathsOnDisk
    };
  }

  async save(
    document: WorkspaceDocument,
    previousSnapshot: VaultFileSet | null,
    options: { overwriteExternal?: boolean } = {}
  ): Promise<{
    ok: boolean;
    document: WorkspaceDocument;
    fileHashes: Record<string, string>;
  }> {
    const outcome = await commitVaultUnitOfWork(
      this.repository,
      document,
      this.fileHashes,
      previousSnapshot ?? this.lastSnapshot,
      { ...options, pathsOnDisk: this.pathsOnDisk }
    );
    if (!outcome.result.ok || hasActiveConflicts(outcome.conflicts)) {
      this.state = {
        ...this.state,
        conflict: outcome.conflicts,
        invalidFiles: outcome.postWriteIssues
      };
      this.onStateChange(this.state, this.lastValidDocument);
      return { ok: false, document: this.lastValidDocument ?? document, fileHashes: this.fileHashes };
    }
    const snapshot = await this.repository.open();
    this.fileHashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
    this.lastSnapshot = snapshot.fileSet;
    this.pathsOnDisk = snapshot.pathsOnDisk;
    this.lastValidDocument = document;
    this.hasLocalDirty = false;
    this.state = { conflict: null, lastExternalMessage: null, invalidFiles: [] };
    this.onStateChange(this.state, document);
    return { ok: true, document, fileHashes: this.fileHashes };
  }

  async refreshFromVault(): Promise<WorkspaceDocument | null> {
    const snapshot = await this.repository.open();
    const { document, errors } = workspaceFromVaultFileSet(snapshot.fileSet);
    if (errors.length || !document) {
      this.state = {
        conflict: createConflictState(
          errors.map((item) => ({
            kind: "parse-invalid",
            path: item.path,
            message: item.message,
            line: item.line
          }))
        ),
        lastExternalMessage: "Vault 文件解析失败",
        invalidFiles: errors
      };
      this.onStateChange(this.state, this.lastValidDocument);
      return null;
    }
    this.fileHashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
    this.lastSnapshot = snapshot.fileSet;
    this.pathsOnDisk = snapshot.pathsOnDisk;
    this.lastValidDocument = document;
    this.hasLocalDirty = false;
    this.state = { conflict: null, lastExternalMessage: null, invalidFiles: [] };
    await persistReconciledEntityPathIndex(this.repository, snapshot.fileSet);
    this.onStateChange(this.state, document);
    return document;
  }

  private async handleWatchEvent(event: VaultWatchEvent): Promise<void> {
    const knownPaths = this.lastSnapshot ? [...buildPathIndexFromFileSet(this.lastSnapshot).values()] : [];
    if (event.type === "delete") {
      if (!filterManagedWatchPaths([event.path], knownPaths).length) return;
      this.state = {
        ...this.state,
        conflict: createConflictState([
          {
            kind: "semantic-delete",
            path: event.path,
            message: `文件 ${event.path} 已在外部删除，等待确认`
          }
        ]),
        lastExternalMessage: `外部删除：${event.path}`
      };
      this.onStateChange(this.state, this.lastValidDocument);
      return;
    }

    const changedPaths = filterManagedWatchPaths(
      event.type === "change" ? event.paths : event.type === "rename" ? [event.to] : [],
      knownPaths
    );
    if (!changedPaths.length) return;

    const snapshot = await this.repository.open();
    const { document, errors } = workspaceFromVaultFileSet(snapshot.fileSet);
    const resolution = resolveExternalChange({
      hasLocalDirty: this.hasLocalDirty,
      changedPaths,
      parseErrors: errors,
      previousValid: Boolean(this.lastValidDocument)
    });

    if (resolution.disposition === "noop") return;

    if (resolution.disposition === "invalid") {
      this.state = {
        conflict: createConflictState(
          resolution.parseErrors.map((item) => ({
            kind: "parse-invalid",
            path: item.path,
            message: item.message,
            line: item.line
          }))
        ),
        lastExternalMessage: resolution.message ?? null,
        invalidFiles: resolution.parseErrors
      };
      this.onStateChange(this.state, this.lastValidDocument);
      return;
    }

    if (resolution.disposition === "conflict") {
      this.state = {
        conflict: createConflictState([
          { kind: "external-dirty", message: resolution.message ?? "外部变化与本地修改冲突" }
        ]),
        lastExternalMessage: resolution.message ?? null,
        invalidFiles: []
      };
      this.onStateChange(this.state, this.lastValidDocument);
      return;
    }

    if (document) {
      this.fileHashes = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk);
      this.lastSnapshot = snapshot.fileSet;
      this.pathsOnDisk = snapshot.pathsOnDisk;
      this.lastValidDocument = document;
      this.state = {
        conflict: null,
        lastExternalMessage: resolution.message ?? null,
        invalidFiles: []
      };
      await persistReconciledEntityPathIndex(this.repository, snapshot.fileSet);
      this.onStateChange(this.state, document);
    }
  }
}
