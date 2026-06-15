import type { WorkspaceDocument } from "../domain/types";
import type { WorkspaceRepository } from "../persistence/indexeddb-repository";

export type SaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

export interface SaveStatusDetail {
  status: SaveStatus;
  revision: number;
  error?: Error;
}

export class SaveCoordinator {
  private pendingDocument: WorkspaceDocument | null = null;
  private pendingContent = "";
  private lastRequestedContent = "";
  private running = false;
  private activeFlush: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private nextRevision: number;

  constructor(
    private readonly repository: WorkspaceRepository,
    initialRevision: number,
    private readonly onStatus: (detail: SaveStatusDetail) => void,
    private readonly debounceMs = 120
  ) {
    this.nextRevision = initialRevision;
  }

  request(document: WorkspaceDocument): number {
    const content = JSON.stringify({ ...document, revision: 0 });
    if (content === this.lastRequestedContent) return this.nextRevision;

    this.lastRequestedContent = content;
    this.nextRevision += 1;
    this.pendingDocument = structuredClone({ ...document, revision: this.nextRevision });
    this.pendingContent = content;
    this.onStatus({ status: "dirty", revision: this.nextRevision });

    if (this.timer !== null) globalThis.clearTimeout(this.timer);
    this.timer = globalThis.setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.debounceMs);
    return this.nextRevision;
  }

  flush(): Promise<void> {
    if (this.timer !== null) {
      globalThis.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.activeFlush) return this.activeFlush;
    if (!this.pendingDocument) return Promise.resolve();
    this.activeFlush = this.runFlush().finally(() => {
      this.activeFlush = null;
    });
    return this.activeFlush;
  }

  private async runFlush(): Promise<void> {
    this.running = true;
    let activeDocument: WorkspaceDocument | null = null;
    let activeContent = "";
    let failed = false;

    try {
      while (this.pendingDocument) {
        const document = this.pendingDocument;
        const content = this.pendingContent;
        activeDocument = document;
        activeContent = content;
        this.pendingDocument = null;
        this.pendingContent = "";
        this.onStatus({ status: "saving", revision: document.revision });
        await this.repository.save(document);

        if (this.lastRequestedContent === content && !this.pendingDocument) {
          this.onStatus({ status: "saved", revision: document.revision });
        }
        activeDocument = null;
        activeContent = "";
      }
    } catch (cause) {
      failed = true;
      if (!this.pendingDocument && activeDocument) {
        this.pendingDocument = activeDocument;
        this.pendingContent = activeContent;
      }
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.onStatus({ status: "error", revision: this.nextRevision, error });
    } finally {
      this.running = false;
      if (this.pendingDocument && !failed) void this.flush();
    }
  }

  hasPendingChanges(): boolean {
    return Boolean(this.pendingDocument || this.running || this.timer !== null);
  }
}
