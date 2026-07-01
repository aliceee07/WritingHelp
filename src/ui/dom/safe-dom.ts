const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function escapeHtmlText(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Escape a value before inserting into a double-quoted HTML attribute. */
export function escapeHtmlAttribute(value: unknown): string {
  return escapeHtmlText(value);
}

export function safeHexColor(value: unknown, fallback = "#4e83c7"): string {
  const color = String(value ?? "").trim();
  return HEX_COLOR_PATTERN.test(color) ? color : fallback;
}

export function formatDataAttribute(name: string, value: unknown): string {
  return `${name}="${escapeHtmlAttribute(value)}"`;
}
