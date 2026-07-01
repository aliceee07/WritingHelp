import type { ActCanvasRuntime } from "./main";

declare global {
  interface Window {
    actCanvasRuntime: ActCanvasRuntime & {
      onVaultDocumentRefresh?(handler: (document: import("./domain/types").WorkspaceDocument) => void): void;
    };
  }
}

export {};
