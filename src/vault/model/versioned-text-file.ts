import type { VaultPath } from "./vault-path";
import type { FileVersion } from "./file-version";

export interface VersionedTextFile {
  path: VaultPath;
  content: string;
  encoding: "utf-8";
  version: FileVersion;
  lineEnding: "lf" | "crlf";
}

export function detectLineEnding(content: string): "lf" | "crlf" {
  return content.includes("\r\n") ? "crlf" : "lf";
}

export function normalizeToLf(content: string): string {
  return String(content ?? "").replace(/\r\n?/g, "\n");
}

export function restoreLineEnding(content: string, ending: "lf" | "crlf"): string {
  const lf = normalizeToLf(content);
  return ending === "crlf" ? lf.replace(/\n/g, "\r\n") : lf;
}
