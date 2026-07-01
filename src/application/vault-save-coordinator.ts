import type { WorkspaceDocument } from "../domain/types";

export type VaultSaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

export interface VaultSaveStatusDetail {
  status: VaultSaveStatus;
  revision: number;
  error?: Error;
}

export class VaultSaveCoordinator {
  private pendingDocument: WorkspaceDocument | null = null;
  private pendingContent = "";
  private lastRequestedContent = "";
  private running = false;
  private activeFlush: Promise<{ ok: boolean; revision: number }> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private nextRevision: number;

  constructor(
    private readonly flushDocument: (document: WorkspaceDocument) => Promise<{ ok: boolean; revision: number }>,
    initialRevision: number,
    private readonly onStatus: (detail: VaultSaveStatusDetail) => void,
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

  flush(): Promise<{ ok: boolean; revision: number }> {
    if (this.timer !== null) {
      globalThis.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.activeFlush) return this.activeFlush;
    if (!this.pendingDocument) return Promise.resolve({ ok: true, revision: this.nextRevision });
    this.activeFlush = this.runFlush().finally(() => {
      this.activeFlush = null;
    });
    return this.activeFlush;
  }

  private async runFlush(): Promise<{ ok: boolean; revision: number }> {
    this.running = true;
    let activeDocument: WorkspaceDocument | null = null;
    let activeContent = "";
    let lastResult = { ok: true, revision: this.nextRevision };

    try {
      while (this.pendingDocument) {
        const document = this.pendingDocument;
        const content = this.pendingContent;
        activeDocument = document;
        activeContent = content;
        this.pendingDocument = null;
        this.pendingContent = "";
        this.onStatus({ status: "saving", revision: document.revision });
        lastResult = await this.flushDocument(document);
        if (!lastResult.ok) {
          this.pendingDocument = activeDocument;
          this.pendingContent = activeContent;
          this.onStatus({ status: "error", revision: document.revision, error: new Error("Vault 保存失败") });
          return lastResult;
        }
        if (this.lastRequestedContent === content && !this.pendingDocument) {
          this.onStatus({ status: "saved", revision: document.revision });
        }
        activeDocument = null;
        activeContent = "";
      }
    } finally {
      this.running = false;
      if (this.pendingDocument) void this.flush();
    }
    return lastResult;
  }

  hasPendingWork(): boolean {
    return Boolean(this.pendingDocument || this.running || this.timer !== null);
  }

  isRunning(): boolean {
    return this.running;
  }
}
