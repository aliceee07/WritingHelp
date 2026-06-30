function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderInline(raw: string): string {
  let result = "";
  let index = 0;
  while (index < raw.length) {
    if (raw.startsWith("**", index)) {
      const end = raw.indexOf("**", index + 2);
      if (end !== -1) {
        result += `<strong>${escapeHtml(raw.slice(index + 2, end))}</strong>`;
        index = end + 2;
        continue;
      }
    }
    const next = raw.indexOf("**", index);
    const chunk = next === -1 ? raw.slice(index) : raw.slice(index, next);
    result += escapeHtml(chunk);
    index = next === -1 ? raw.length : next;
  }
  return result;
}

function isBlankLine(line: string): boolean {
  return line.trim() === "";
}

function isHeading(line: string): boolean {
  return /^#{1,3}\s/.test(line);
}

function isListItem(line: string): boolean {
  return /^[-*]\s/.test(line);
}

function isBlockquote(line: string): boolean {
  return line.startsWith("> ");
}

function isStructuralLine(line: string): boolean {
  return isHeading(line) || isListItem(line) || isBlockquote(line);
}

function headingTag(line: string): { tag: string; text: string } | null {
  const match = line.match(/^(#{1,3})\s+(.*)$/);
  if (!match) return null;
  const level = match[1].length;
  return { tag: `h${level}`, text: match[2] };
}

function collectParagraph(lines: string[], start: number): { html: string; next: number } {
  const parts: string[] = [];
  let index = start;
  while (index < lines.length && !isBlankLine(lines[index]) && !isStructuralLine(lines[index])) {
    parts.push(lines[index]);
    index += 1;
  }
  return {
    html: `<p>${renderInline(parts.join("\n"))}</p>`,
    next: index
  };
}

function collectList(lines: string[], start: number): { html: string; next: number } {
  const items: string[] = [];
  let index = start;
  while (index < lines.length && isListItem(lines[index])) {
    items.push(lines[index].replace(/^[-*]\s+/, ""));
    index += 1;
  }
  return {
    html: `<ul>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ul>`,
    next: index
  };
}

function collectBlockquote(lines: string[], start: number): { html: string; next: number } {
  const parts: string[] = [];
  let index = start;
  while (index < lines.length && isBlockquote(lines[index])) {
    parts.push(lines[index].slice(2));
    index += 1;
  }
  return {
    html: `<blockquote>${renderInline(parts.join("\n"))}</blockquote>`,
    next: index
  };
}

export function renderMarkdownPreview(md: string): string {
  const lines = String(md ?? "").replaceAll("\r\n", "\n").replaceAll("\r", "\n").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (isBlankLine(line)) {
      index += 1;
      continue;
    }

    const heading = headingTag(line);
    if (heading) {
      blocks.push(`<${heading.tag}>${renderInline(heading.text)}</${heading.tag}>`);
      index += 1;
      continue;
    }

    if (isListItem(line)) {
      const list = collectList(lines, index);
      blocks.push(list.html);
      index = list.next;
      continue;
    }

    if (isBlockquote(line)) {
      const quote = collectBlockquote(lines, index);
      blocks.push(quote.html);
      index = quote.next;
      continue;
    }

    const paragraph = collectParagraph(lines, index);
    blocks.push(paragraph.html);
    index = paragraph.next;
  }

  return blocks.join("");
}
