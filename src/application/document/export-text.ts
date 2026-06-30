/** Human-readable export/manuscript Markdown text helpers. */

export function markdownText(value: string | undefined): string {
  return String(value || "")
    .replaceAll("\\", "\\\\")
    .replaceAll(/([*_`[\]<>])/g, "\\$1")
    .trim();
}

export function lineText(value: string | undefined, fallback = "未填写"): string {
  return markdownText(value) || fallback;
}

export function listOrFallback(values: string[], fallback = "无"): string {
  return values.length ? values.map((value) => markdownText(value)).join("、") : fallback;
}

export function trimExportMarkdown(lines: string[]): string {
  return `${lines.join("\n").trim()}\n`;
}
