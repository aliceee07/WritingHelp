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
import { validateWorkspaceDocument } from "./domain/invariants";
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
}

function dispatchSaveStatus(detail: SaveStatusDetail) {
  window.dispatchEvent(new CustomEvent("actcanvas-save-status", { detail }));
}

let runtime: ActCanvasRuntime;

try {
  const repository = await IndexedDbWorkspaceRepository.open();
  const initialWorkspace = await repository.load();
  const coordinator = new SaveCoordinator(
    repository,
    Number(initialWorkspace?.revision || 0),
    dispatchSaveStatus
  );

  runtime = {
    initialWorkspace,
    initializationError: null,
    save(document) {
      return coordinator.request(document);
    },
    flush() {
      return coordinator.flush();
    },
    hasPendingChanges() {
      return coordinator.hasPendingChanges();
    },
    reset() {
      return repository.reset();
    },
    createSnapshot(document, reason) {
      return repository.createSnapshot(document, reason);
    },
    listSnapshots() {
      return repository.listSnapshots();
    },
    validate(document) {
      return validateWorkspaceDocument(document);
    },
    migrate(document) {
      return migrateWorkspaceDocument(document);
    },
    mergeIncrementally(current, incoming) {
      return mergeWorkspaceIncrementally(current, incoming);
    },
    execute(document, command) {
      return executeWorkspaceCommand(document, command);
    },
    generateManuscript(project, canvas) {
      return generateStoryManuscript(project, canvas);
    },
    serializeLinearCanvasDocument(project, canvas) {
      return serializeLinearCanvasDocument(project, canvas);
    },
    parseLinearCanvasDocument(markdown) {
      return parseLinearCanvasDocument(markdown);
    },
    serializeDocument(kind, ctx) {
      const { workspace, ...context } = ctx;
      return requireDocumentTarget(kind).serialize(workspace, context);
    },
    parseDocument(kind, markdown, context) {
      return requireDocumentTarget(kind).parse(markdown, context);
    },
    previewDocumentDeletions(kind, workspace, context, parsedDoc) {
      return previewDocumentDeletions(kind, workspace, context, parsedDoc);
    },
    renderMarkdownPreview(md) {
      return renderMarkdownPreview(md);
    },
    generateGameContentExport(project, workspaceSchemaVersion) {
      return generateGameContentExport(project, workspaceSchemaVersion);
    },
    generateGameContentMarkdown(exportData) {
      return generateGameContentMarkdown(exportData);
    },
    loadAiConfig() {
      return loadAiProviderConfig();
    },
    saveAiConfig(config) {
      saveAiProviderConfig(config);
    },
    createAiInput(project, canvas, scope) {
      return createAiOptimizationInput(project, canvas, scope);
    },
    testAiConnection(config) {
      return testAiProviderConnection(config);
    },
    requestAiOptimization(config, input) {
      return requestAiOptimization(config, input);
    },
    applyAiOptimization(document, input, result, model) {
      return applyAiOptimization(document, input, result, model);
    }
  };
} catch (cause) {
  const initializationError = cause instanceof Error ? cause : new Error(String(cause));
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
    validate(document) {
      return validateWorkspaceDocument(document);
    },
    migrate(document) {
      return migrateWorkspaceDocument(document);
    },
    mergeIncrementally(current, incoming) {
      return mergeWorkspaceIncrementally(current, incoming);
    },
    execute(document, command) {
      return executeWorkspaceCommand(document, command);
    },
    generateManuscript(project, canvas) {
      return generateStoryManuscript(project, canvas);
    },
    serializeLinearCanvasDocument(project, canvas) {
      return serializeLinearCanvasDocument(project, canvas);
    },
    parseLinearCanvasDocument(markdown) {
      return parseLinearCanvasDocument(markdown);
    },
    serializeDocument(kind, ctx) {
      const { workspace, ...context } = ctx;
      return requireDocumentTarget(kind).serialize(workspace, context);
    },
    parseDocument(kind, markdown, context) {
      return requireDocumentTarget(kind).parse(markdown, context);
    },
    previewDocumentDeletions(kind, workspace, context, parsedDoc) {
      return previewDocumentDeletions(kind, workspace, context, parsedDoc);
    },
    renderMarkdownPreview(md) {
      return renderMarkdownPreview(md);
    },
    generateGameContentExport(project, workspaceSchemaVersion) {
      return generateGameContentExport(project, workspaceSchemaVersion);
    },
    generateGameContentMarkdown(exportData) {
      return generateGameContentMarkdown(exportData);
    },
    loadAiConfig() {
      return loadAiProviderConfig();
    },
    saveAiConfig(config) {
      saveAiProviderConfig(config);
    },
    createAiInput(project, canvas, scope) {
      return createAiOptimizationInput(project, canvas, scope);
    },
    testAiConnection(config) {
      return testAiProviderConnection(config);
    },
    requestAiOptimization(config, input) {
      return requestAiOptimization(config, input);
    },
    applyAiOptimization(document, input, result, model) {
      return applyAiOptimization(document, input, result, model);
    }
  };
}

window.actCanvasRuntime = runtime;
// @ts-expect-error The legacy UI script is migrated incrementally behind the typed runtime boundary.
await import("../app.js");
installModalAccessibility();
