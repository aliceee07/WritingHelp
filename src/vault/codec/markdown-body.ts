const USER_ZONE_MARKER = "<!-- actcanvas:user-zone -->";

export interface MarkdownSection {
  heading: string;
  level: number;
  content: string;
}

export interface ParsedMarkdownBody {
  title: string;
  titleLevel: number;
  sections: MarkdownSection[];
  preamble: string;
  userZone: string;
  trailing: string;
}

export function extractTitle(body: string): { title: string; titleLevel: number; rest: string } {
  const normalized = String(body ?? "").replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  let index = 0;
  while (index < lines.length && !lines[index]?.trim()) index += 1;
  if (index >= lines.length) return { title: "", titleLevel: 0, rest: "" };
  const match = /^(#{1,6})\s+(.+)$/.exec(lines[index] ?? "");
  if (!match) return { title: "", titleLevel: 0, rest: normalized };
  return {
    title: match[2]?.trim() ?? "",
    titleLevel: match[1]?.length ?? 1,
    rest: lines.slice(index + 1).join("\n")
  };
}

export function splitSections(body: string): ParsedMarkdownBody {
  const normalized = String(body ?? "").replace(/\r\n?/g, "\n");
  const { title, titleLevel, rest } = extractTitle(normalized);
  const markerIndex = rest.indexOf(USER_ZONE_MARKER);
  const managedPart = markerIndex >= 0 ? rest.slice(0, markerIndex) : rest;
  const userZone = markerIndex >= 0 ? rest.slice(markerIndex + USER_ZONE_MARKER.length).replace(/^\n/, "") : "";

  const lines = managedPart.split("\n");
  const sections: MarkdownSection[] = [];
  const preambleLines: string[] = [];
  let current: MarkdownSection | null = null;
  let inPreamble = true;

  for (const line of lines) {
    const headingMatch = /^(#{2,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      inPreamble = false;
      if (current) sections.push(current);
      current = {
        heading: headingMatch[2]?.trim() ?? "",
        level: headingMatch[1]?.length ?? 2,
        content: ""
      };
      continue;
    }
    if (inPreamble) {
      preambleLines.push(line);
    } else if (current) {
      current.content += (current.content ? "\n" : "") + line;
    }
  }
  if (current) sections.push(current);

  return {
    title,
    titleLevel,
    sections: sections.map((section) => ({
      ...section,
      content: section.content.replace(/^\n+|\n+$/g, "")
    })),
    preamble: preambleLines.join("\n").replace(/^\n+|\n+$/g, ""),
    userZone: userZone.replace(/^\n+|\n+$/g, ""),
    trailing: ""
  };
}

export function getSection(sections: MarkdownSection[], heading: string): string {
  const found = sections.find((section) => section.heading === heading);
  return found?.content ?? "";
}

export function buildMarkdownBody(options: {
  title: string;
  titleLevel?: number;
  preamble?: string;
  sections?: Array<{ heading: string; content: string; level?: number }>;
  userZone?: string;
  blockquote?: string;
}): string {
  const lines: string[] = [];
  const level = options.titleLevel ?? 1;
  if (options.title) {
    lines.push(`${"#".repeat(level)} ${options.title}`);
    lines.push("");
  }
  if (options.blockquote?.trim()) {
    options.blockquote
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .forEach((line) => lines.push(`> ${line}`));
    lines.push("");
  }
  if (options.preamble?.trim()) {
    lines.push(options.preamble.trim());
    lines.push("");
  }
  for (const section of options.sections ?? []) {
    if (!section.heading && !section.content.trim()) continue;
    lines.push(`${"#".repeat(section.level ?? 2)} ${section.heading}`);
    lines.push("");
    if (section.content.trim()) {
      lines.push(section.content.replace(/\r\n?/g, "\n"));
      lines.push("");
    }
  }
  if (options.userZone?.trim()) {
    lines.push(USER_ZONE_MARKER);
    lines.push(options.userZone.replace(/\r\n?/g, "\n"));
    lines.push("");
  }
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

export { USER_ZONE_MARKER };
