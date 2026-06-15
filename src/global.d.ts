import type { ActCanvasRuntime } from "./main";

declare global {
  interface Window {
    actCanvasRuntime: ActCanvasRuntime;
  }
}

export {};
