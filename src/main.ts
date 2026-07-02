import { SaveCoordinator, type SaveStatusDetail } from "./application/save-coordinator";
import {
  executeWorkspaceCommand,
  type WorkspaceCommand
} from "./application/commands/workspace";
import {
  generateGameContentExport,
  generateGameContentMarkdown
} from "./application/game-content-export";
import { generateStoryManuscript } from "./application/story-manuscript";
import {
  parseLinearCanvasDocument,
  serializeLinearCanvasDocument,
  type ParsedCanvasDocument
} from "./application/canvas-document";
import type { DocumentIssue } from "./application/document/framework";
import { previewDocumentDeletions } from "./application/document/deletion-preview";
import type { DocumentDeletionPreview } from "./application/document/deletion-preview";
import { requireDocumentTarget } from "./application/document/framework";
import { renderMarkdownPreview } from "./application/document/markdown-preview";
import "./application/document/targets";
import { mergeWorkspaceIncrementally, type IncrementalWorkspaceImport } from "./application/workspace-import";
import {
  commitStoryCanvasViewToProject,
  readWorkspaceDocument,
  workspaceWithStoryCanvasView,
  type StoryCanvasViewState,
  type WorkspaceRootFields
} from "./application/workspace/story-canvas-session";
import { validateWorkspaceDocument } from "./domain/invariants";
import type { ValidationResult } from "./domain/invariants";
import {
  assertSecureEntityId,
  generateEntityId,
  isLegacyReadableEntityId,
  isSecureEntityId,
  validateEntityId
} from "./domain/identity";
import { CURRENT_WORKSPACE_SCHEMA_VERSION } from "./domain/schema-version";
import { escapeHtmlAttribute, escapeHtmlText, safeHexColor } from "./ui/dom/safe-dom";
import type {
  GameContentExport,
  GameProject,
  LinearCanvas,
  NarrativeCanvas,
  Project,
  WorkspaceDocument,
  WorkspaceSchemaVersion
} from "./domain/types";
import {
  IndexedDbWorkspaceRepository,
  type WorkspaceSnapshot
} from "./persistence/indexeddb-repository";
import { migrateWorkspaceDocument } from "./persistence/migrations";
import { installModalAccessibility } from "./ui/modal-accessibility";
import {
  applyAiOptimization,
  createAiOptimizationInput
} from "./ai/optimization";
import {
  loadAiProviderConfig,
  saveAiProviderConfig
} from "./ai/config";
import {
  type AiConnectionTestResult,
  requestAiOptimization,
  testAiProviderConnection
} from "./ai/siliconflow-client";
import type {
  AiOptimizationInput,
  AiOptimizationResult,
  AiOptimizationScope,
  AiProviderConfig,
  AiRequestResult
} from "./ai/types";
import {
  WorkspaceSession,
  type ExportVaultResult,
  type VaultConflictResolution,
  type VaultRuntimeState
} from "./bootstrap/workspace-session";
import type { WorkspaceAuthorityMode } from "./bootstrap/workspace-mode";
import { FEATURE_FLAGS } from "./bootstrap/feature-flags";
import {
  branchCanvasRenderBudget,
  BRANCH_CANVAS_MAX_RENDERED_EDGES,
  BRANCH_CANVAS_MAX_RENDERED_NODES
} from "./ui/render/canvas-render-limits";
import { setRegionInert } from "./ui/accessibility/inert-region";
import { rebuildCanvasFromNarrativeView } from "./vault/json-canvas/narrative-canvas-projector";
import type { VaultFileSet } from "./vault/model/entity-types";

export interface ActCanvasRuntime {
  initialWorkspace: WorkspaceDocument | null;
  initializationError: Error | null;
  save(document: WorkspaceDocument): number;
  flush(): Promise<void>;
  hasPendingChanges(): boolean;
  reset(): Promise<void>;
  createSnapshot(document: WorkspaceDocument, reason: string): Promise<void>;
  listSnapshots(): Promise<WorkspaceSnapshot[]>;
  validate(document: unknown): ReturnType<typeof validateWorkspaceDocument>;
  migrate(document: unknown): WorkspaceDocument;
  currentWorkspaceSchemaVersion: WorkspaceSchemaVersion;
  validateEntityId(
    value: unknown,
    path: string,
    mode: "legacy-read" | "strict"
  ): ValidationResult;
  isLegacyReadableEntityId(value: unknown): boolean;
  isSecureEntityId(value: unknown): boolean;
  assertSecureEntityId(value: unknown, label?: string): string;
  generateEntityId(prefix?: string): string;
  escapeHtmlText(value: unknown): string;
  escapeHtmlAttribute(value: unknown): string;
  safeHexColor(value: unknown, fallback?: string): string;
  mergeIncrementally(
    current: WorkspaceDocument,
    incoming: WorkspaceDocument
  ): IncrementalWorkspaceImport;
  execute(document: WorkspaceDocument, command: WorkspaceCommand): WorkspaceDocument;
  generateManuscript(project: Project, canvas: NarrativeCanvas): string;
  serializeLinearCanvasDocument(project: Project, canvas: LinearCanvas): string;
  parseLinearCanvasDocument(markdown: string): {
    doc: ParsedCanvasDocument;
    issues: DocumentIssue[];
  };
  serializeDocument(
    kind: string,
    ctx: { workspace: WorkspaceDocument } & Record<string, unknown>
  ): string;
  parseDocument(
    kind: string,
    markdown: string,
    context?: Record<string, unknown>
  ): { doc: unknown; issues: DocumentIssue[] };
  previewDocumentDeletions(
    kind: string,
    workspace: WorkspaceDocument,
    context: { projectId: string },
    parsedDoc: unknown
  ): DocumentDeletionPreview;
  renderMarkdownPreview(md: string): string;
  generateGameContentExport(
    project: GameProject,
    workspaceSchemaVersion: WorkspaceSchemaVersion
  ): GameContentExport;
  generateGameContentMarkdown(exportData: GameContentExport): string;
  loadAiConfig(): AiProviderConfig;
  saveAiConfig(config: AiProviderConfig): void;
  createAiInput(
    project: Project,
    canvas: NarrativeCanvas,
    scope: AiOptimizationScope
  ): AiOptimizationInput;
  testAiConnection(config: AiProviderConfig): Promise<AiConnectionTestResult>;
  requestAiOptimization(
    config: AiProviderConfig,
    input: AiOptimizationInput
  ): Promise<AiRequestResult>;
  applyAiOptimization(
    document: WorkspaceDocument,
    input: AiOptimizationInput,
    result: AiOptimizationResult,
    model: string
  ): WorkspaceDocument;
  readWorkspaceDocument(fields: WorkspaceRootFields): WorkspaceDocument;
  commitStoryCanvasView(project: Project, view: StoryCanvasViewState): void;
  workspaceWithStoryCanvasView(
    workspace: WorkspaceDocument,
    view: StoryCanvasViewState,
    projectId: string
  ): WorkspaceDocument;
  vault: {
    getState(): VaultRuntimeState;
    getMode(): WorkspaceAuthorityMode;
    authorityModeEnabled: boolean;
    supportsDirectoryWrite: boolean;
    exportLegacyWorkspace(
      document: WorkspaceDocument,
      options?: import("./bootstrap/workspace-session").ExportVaultOptions
    ): Promise<ExportVaultResult>;
    activateVaultAuthority(document: WorkspaceDocument): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }>;
    reconnectVaultAuthority(): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }>;
    switchToLegacyMode(): Promise<WorkspaceDocument | null>;
    recoverAfterCacheClear(): Promise<WorkspaceDocument | null>;
    resolveConflict(
      resolution: VaultConflictResolution,
      localDocument: WorkspaceDocument
    ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }>;
    markDirty(): void;
    setTestRepository(repo: import("./infrastructure/browser-fs/fake-filesystem-vault-repository").FakeFilesystemVaultRepository): void;
    activateFakeVaultSession(
      document: WorkspaceDocument,
      fileSet?: import("./vault/model/entity-types").VaultFileSet | null
    ): Promise<{ ok: boolean; message: string; document?: WorkspaceDocument }>;
    simulateTestVaultExternalWrite(path: string, content: string): void;
    simulateTestVaultExternalRename(from: string, to: string): void;
    simulateReconnectRequiredForTest(directoryName?: string, issue?: import("./bootstrap/vault-connection").VaultConnectionIssue): void;
    readTestVaultFile(path: string): string | null;
    isVaultDirty(): boolean;
    hasVaultConflict(): boolean;
    rebuildCanvasFromNarrativeView: typeof rebuildCanvasFromNarrativeView;
  };
  branchCanvasRenderBudget(totalNodes: number, totalEdges?: number): ReturnType<typeof branchCanvasRenderBudget>;
  branchCanvasMaxRenderedNodes: number;
  branchCanvasMaxRenderedEdges: number;
  setRegionInert(container: HTMLElement, inert: boolean): void;
}

function dispatchSaveStatus(detail: SaveStatusDetail) {
  window.dispatchEvent(new CustomEvent("actcanvas-save-status", { detail }));
}

function dispatchVaultState(state: VaultRuntimeState) {
  window.dispatchEvent(new CustomEvent("actcanvas-vault-state", { detail: state }));
}

let runtime: ActCanvasRuntime;
let workspaceSession: WorkspaceSession | null = null;

function createSharedRuntimeMethods(initializationError: Error | null) {
  return {
    validate(document: unknown) {
      return validateWorkspaceDocument(document);
    },
    migrate(document: unknown) {
      return migrateWorkspaceDocument(document);
    },
    currentWorkspaceSchemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
    validateEntityId,
    isLegacyReadableEntityId,
    isSecureEntityId,
    assertSecureEntityId,
    generateEntityId,
    escapeHtmlText,
    escapeHtmlAttribute,
    safeHexColor,
    mergeIncrementally(current: WorkspaceDocument, incoming: WorkspaceDocument) {
      return mergeWorkspaceIncrementally(current, incoming);
    },
    execute(document: WorkspaceDocument, command: WorkspaceCommand) {
      return executeWorkspaceCommand(document, command);
    },
    generateManuscript(project: Project, canvas: NarrativeCanvas) {
      return generateStoryManuscript(project, canvas);
    },
    serializeLinearCanvasDocument(project: Project, canvas: LinearCanvas) {
      return serializeLinearCanvasDocument(project, canvas);
    },
    parseLinearCanvasDocument(markdown: string) {
      return parseLinearCanvasDocument(markdown);
    },
    serializeDocument(kind: string, ctx: { workspace: WorkspaceDocument } & Record<string, unknown>) {
      const { workspace, ...context } = ctx;
      return requireDocumentTarget(kind).serialize(workspace, context);
    },
    parseDocument(kind: string, markdown: string, context?: Record<string, unknown>) {
      return requireDocumentTarget(kind).parse(markdown, context);
    },
    previewDocumentDeletions(
      kind: string,
      workspace: WorkspaceDocument,
      context: { projectId: string },
      parsedDoc: unknown
    ) {
      return previewDocumentDeletions(kind, workspace, context, parsedDoc);
    },
    renderMarkdownPreview(md: string) {
      return renderMarkdownPreview(md);
    },
    generateGameContentExport(project: GameProject, workspaceSchemaVersion: WorkspaceSchemaVersion) {
      return generateGameContentExport(project, workspaceSchemaVersion);
    },
    generateGameContentMarkdown(exportData: GameContentExport) {
      return generateGameContentMarkdown(exportData);
    },
    loadAiConfig() {
      return loadAiProviderConfig();
    },
    saveAiConfig(config: AiProviderConfig) {
      saveAiProviderConfig(config);
    },
    createAiInput(project: Project, canvas: NarrativeCanvas, scope: AiOptimizationScope) {
      return createAiOptimizationInput(project, canvas, scope);
    },
    testAiConnection(config: AiProviderConfig) {
      return testAiProviderConnection(config);
    },
    requestAiOptimization(config: AiProviderConfig, input: AiOptimizationInput) {
      return requestAiOptimization(config, input);
    },
    applyAiOptimization(
      document: WorkspaceDocument,
      input: AiOptimizationInput,
      result: AiOptimizationResult,
      model: string
    ) {
      return applyAiOptimization(document, input, result, model);
    },
    readWorkspaceDocument(fields: WorkspaceRootFields) {
      return readWorkspaceDocument(fields);
    },
    commitStoryCanvasView(project: Project, view: StoryCanvasViewState) {
      commitStoryCanvasViewToProject(view, project);
    },
    workspaceWithStoryCanvasView(
      workspace: WorkspaceDocument,
      view: StoryCanvasViewState,
      projectId: string
    ) {
      return workspaceWithStoryCanvasView(workspace, view, projectId);
    },
    branchCanvasRenderBudget,
    branchCanvasMaxRenderedNodes: BRANCH_CANVAS_MAX_RENDERED_NODES,
    branchCanvasMaxRenderedEdges: BRANCH_CANVAS_MAX_RENDERED_EDGES,
    setRegionInert
  };
}

try {
  const repository = await IndexedDbWorkspaceRepository.open();
  const legacyInitial = await repository.load();
  const coordinator = new SaveCoordinator(
    repository,
    Number(legacyInitial?.revision || 0),
    dispatchSaveStatus
  );

  let vaultRefreshHandler: ((document: WorkspaceDocument) => void) | null = null;

  workspaceSession = new WorkspaceSession(
    repository,
    coordinator,
    (state) => dispatchVaultState(state),
    (document) => vaultRefreshHandler?.(document),
    (detail) => dispatchSaveStatus(detail)
  );
  const initialWorkspace = await workspaceSession.initialize();

  runtime = {
    initialWorkspace,
    initializationError: null,
    save(document) {
      if (workspaceSession?.isVaultReconnectRequired()) {
        const revision = workspaceSession.recordBlockedSave(document);
        dispatchSaveStatus({
          status: "error",
          revision,
          error: new Error(workspaceSession.getRuntimeState().blockedActionMessage)
        });
        return revision;
      }
      if (workspaceSession?.isVaultSaveActive()) {
        workspaceSession.markDirty();
        return workspaceSession.requestVaultSave(document);
      }
      return coordinator.request(document);
    },
    async flush() {
      if (workspaceSession?.isVaultReconnectRequired()) {
        dispatchSaveStatus({
          status: "error",
          revision: 0,
          error: new Error(workspaceSession.getRuntimeState().blockedActionMessage)
        });
        return;
      }
      if (workspaceSession?.isVaultSaveActive()) {
        await workspaceSession.flushVaultSave();
        return;
      }
      return coordinator.flush();
    },
    hasPendingChanges() {
      if (workspaceSession?.isVaultReconnectRequired()) {
        return workspaceSession.hasBlockedPendingChanges();
      }
      if (workspaceSession?.isVaultSaveActive()) {
        return workspaceSession.hasVaultPendingWork() || Boolean(workspaceSession.getRuntimeState().sync.conflict);
      }
      return coordinator.hasPendingChanges();
    },
    reset() {
      workspaceSession?.assertLegacyStorageWritable();
      return repository.reset();
    },
    createSnapshot(document, reason) {
      workspaceSession?.assertLegacyStorageWritable();
      return repository.createSnapshot(document, reason);
    },
    listSnapshots() {
      return repository.listSnapshots();
    },
    ...createSharedRuntimeMethods(null),
    vault: {
      getState() {
        return workspaceSession?.getRuntimeState() ?? {
          mode: "legacy-indexeddb",
          authorityLabel: "IndexedDB 工作区",
          sync: { conflict: null, lastExternalMessage: null, invalidFiles: [] },
          vaultDirectoryName: null,
          vaultAuthorityEnabled: false,
          connection: "disconnected",
          connectionIssue: null,
          saveBlocked: false,
          reconnectDirty: false,
          experimentalVaultBadge: false,
          blockedActionLabel: "恢复 Vault",
          blockedActionMessage: ""
        };
      },
      getMode() {
        return workspaceSession?.getMode() ?? "legacy-indexeddb";
      },
      authorityModeEnabled: FEATURE_FLAGS.vaultAuthorityModeEnabled,
      supportsDirectoryWrite: FEATURE_FLAGS.browserVaultDirectoryWrite,
      exportLegacyWorkspace(document, options) {
        return workspaceSession!.exportLegacyWorkspaceToVault(document, options);
      },
      activateVaultAuthority(document) {
        return workspaceSession!.activateVaultAuthority(document);
      },
      reconnectVaultAuthority() {
        return workspaceSession!.reconnectVaultAuthority();
      },
      switchToLegacyMode() {
        return workspaceSession!.switchToLegacyMode();
      },
      recoverAfterCacheClear() {
        return workspaceSession!.recoverFromVaultAfterCacheClear();
      },
      resolveConflict(resolution, localDocument) {
        return workspaceSession!.resolveConflict(resolution, localDocument);
      },
      markDirty() {
        workspaceSession?.markDirty();
      },
      setTestRepository(repo) {
        workspaceSession?.setTestRepository(repo);
      },
      activateFakeVaultSession(document, fileSet) {
        return workspaceSession!.activateFakeVaultSession(document, fileSet);
      },
      simulateTestVaultExternalWrite(path, content) {
        workspaceSession?.simulateTestVaultExternalWrite(path, content);
      },
      simulateTestVaultExternalRename(from, to) {
        workspaceSession?.simulateTestVaultExternalRename(from, to);
      },
      simulateReconnectRequiredForTest(directoryName, issue) {
        workspaceSession?.simulateReconnectRequiredForTest(directoryName, issue);
      },
      readTestVaultFile(path) {
        return workspaceSession?.readTestVaultFile(path) ?? null;
      },
      isVaultDirty() {
        return workspaceSession?.isVaultDirty() ?? false;
      },
      hasVaultConflict() {
        return workspaceSession?.hasVaultConflict() ?? false;
      },
      rebuildCanvasFromNarrativeView
    },
    onVaultDocumentRefresh(handler: (document: WorkspaceDocument) => void) {
      vaultRefreshHandler = handler;
    }
  } as ActCanvasRuntime & {
    onVaultDocumentRefresh(handler: (document: WorkspaceDocument) => void): void;
  };
  dispatchVaultState(workspaceSession.getRuntimeState());
} catch (cause) {
  const initializationError = cause instanceof Error ? cause : new Error(String(cause));
  const shared = createSharedRuntimeMethods(initializationError);
  runtime = {
    initialWorkspace: null,
    initializationError,
    save(document) {
      const revision = Number(document.revision || 0) + 1;
      dispatchSaveStatus({ status: "error", revision, error: initializationError });
      return revision;
    },
    async flush() {},
    hasPendingChanges() {
      return false;
    },
    async reset() {
      throw initializationError;
    },
    async createSnapshot() {
      throw initializationError;
    },
    async listSnapshots() {
      throw initializationError;
    },
    ...shared,
    vault: {
      getState() {
        return {
          mode: "legacy-indexeddb" as const,
          authorityLabel: "不可用",
          sync: { conflict: null, lastExternalMessage: null, invalidFiles: [] },
          vaultDirectoryName: null,
          vaultAuthorityEnabled: false,
          connection: "disconnected" as const,
          connectionIssue: null,
          saveBlocked: false,
          reconnectDirty: false,
          experimentalVaultBadge: false,
          blockedActionLabel: "恢复 Vault",
          blockedActionMessage: ""
        };
      },
      getMode() {
        return "legacy-indexeddb" as const;
      },
      authorityModeEnabled: false,
      supportsDirectoryWrite: false,
      async exportLegacyWorkspace() {
        throw initializationError;
      },
      async activateVaultAuthority() {
        throw initializationError;
      },
      async reconnectVaultAuthority() {
        throw initializationError;
      },
      async switchToLegacyMode() {
        throw initializationError;
      },
      async recoverAfterCacheClear() {
        throw initializationError;
      },
      async resolveConflict() {
        throw initializationError;
      },
      markDirty() {},
      setTestRepository() {
        throw initializationError;
      },
      async activateFakeVaultSession() {
        throw initializationError;
      },
      simulateTestVaultExternalWrite() {
        throw initializationError;
      },
      simulateTestVaultExternalRename() {
        throw initializationError;
      },
      simulateReconnectRequiredForTest() {
        throw initializationError;
      },
      readTestVaultFile() {
        return null;
      },
      isVaultDirty() {
        return false;
      },
      hasVaultConflict() {
        return false;
      },
      rebuildCanvasFromNarrativeView
    }
  };
}

window.actCanvasRuntime = runtime;
// @ts-expect-error The legacy UI script is migrated incrementally behind the typed runtime boundary.
await import("../app.js");
installModalAccessibility();
