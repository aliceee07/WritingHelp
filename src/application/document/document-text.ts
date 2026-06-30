/** Editable round-trip text escaping (DocumentTarget serialize/parse). */

export function escapeDocumentText(value: string | undefined): string {
  return String(value ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .replaceAll("\n", "\\n")
    .replaceAll("<!--", "<\\!--");
}

export function unescapeDocumentText(value: string): string {
  let out = "";
  for (let index = 0; index < value.length; index += 1) {
    const ch = value[index];
    if (ch === "\\" && index + 1 < value.length) {
      const next = value[index + 1];
      index += 1;
      out += next === "n" ? "\n" : next;
    } else {
      out += ch;
    }
  }
  return out;
}
