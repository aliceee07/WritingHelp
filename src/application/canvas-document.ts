import type { LinearCanvas, Project, StoryBlock } from "../domain/types";

export interface ParsedCanvasDocument {
  logline?: string;
  acts: Array<{
    index: number;
    title?: string;
    subtitle?: string;
    description?: string;
  }>;
  blocks: Array<{
    id?: string;
    actIndex: number;
    title: string;
    summary: string;
    theory: string;
    emotion: number;
    characterNames: string[];
    notes: string;
  }>;
}

export interface CanvasDocumentParseIssue {
  message: string;
}

const FIELD_BEAT = "结构节拍";
const FIELD_CHARACTERS = "出场角色";
const FIELD_EMOTION = "情绪";
const FIELD_SUBTITLE = "副标题";
const FIELD_DUTY = "本幕职责";
const EMOTION_MIN = -5;
const EMOTION_MAX = 5;

function escapeText(value: string | undefined): string {
  return String(value ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .replaceAll("\n", "\\n")
    .replaceAll("<!--", "<\\!--");
}

const STRUCTURAL_PREFIX = new RegExp(
  `^(#|>|${FIELD_BEAT}|${FIELD_CHARACTERS}|${FIELD_EMOTION}|${FIELD_SUBTITLE}|${FIELD_DUTY})`
);

// Multi-line summaries are serialized as natural physical lines (one markdown line
// per summary line) rather than a single line with a literal "\n" sequence. Each
// line is escaped on its own: backslashes and HTML-comment openers are escaped, and
// a protective leading backslash is added when a line would otherwise be mistaken for
// a heading/quote/field. Notably, real newlines are NOT collapsed into literal "\n".
function escapeSummaryLine(line: string): string {
  const escaped = String(line).replaceAll("\\", "\\\\").replaceAll("<!--", "<\\!--");
  return STRUCTURAL_PREFIX.test(escaped) ? `\\${escaped}` : escaped;
}

function serializeSummary(summary: string): string[] {
  return String(summary)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => escapeSummaryLine(line));
}

function unescapeText(value: string): string {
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

function characterNamesFor(project: Project, block: StoryBlock): string[] {
  return block.characters
    .map((characterId) => project.characters.find((character) => character.id === characterId)?.name)
    .filter((name): name is string => Boolean(name));
}

function clampEmotion(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(EMOTION_MIN, Math.min(EMOTION_MAX, Math.round(value)));
}

export function serializeLinearCanvasDocument(project: Project, canvas: LinearCanvas): string {
  const lines: string[] = [`# ${escapeText(project.name)}`];
  if (project.logline && project.logline.trim()) {
    lines.push(`> ${escapeText(project.logline)}`);
  }
  lines.push("");

  const placements = [...canvas.placements].sort((a, b) => a.order - b.order);

  canvas.acts.forEach((act, actIndex) => {
    const actNumber = String(actIndex + 1).padStart(2, "0");
    lines.push(`## ACT ${actNumber} · ${escapeText(act.title)} <!--act:${actIndex}-->`);
    if (act.subtitle && act.subtitle.trim()) {
      lines.push(`${FIELD_SUBTITLE}: ${escapeText(act.subtitle)}`);
    }
    if (act.description && act.description.trim()) {
      lines.push(`${FIELD_DUTY}: ${escapeText(act.description)}`);
    }
    lines.push("");

    const actPlacements = placements.filter((placement) => placement.act === actIndex);
    actPlacements.forEach((placement) => {
      const block = project.storyBlocks.find((candidate) => candidate.id === placement.blockId);
      if (!block) return;
      lines.push(`### ${escapeText(block.title)} <!--block:${block.id}-->`);
      lines.push("");
      if (block.summary && block.summary.trim()) {
        serializeSummary(block.summary).forEach((summaryLine) => lines.push(summaryLine));
        lines.push("");
      }
      const names = characterNamesFor(project, block);
      lines.push(`${FIELD_BEAT}: ${escapeText(block.theory)}`);
      lines.push(`${FIELD_CHARACTERS}: ${names.map((name) => escapeText(name)).join("、")}`);
      lines.push(`${FIELD_EMOTION}: ${clampEmotion(block.emotion)}`);
      if (block.notes && block.notes.trim()) {
        lines.push("");
        String(block.notes)
          .split("\n")
          .forEach((noteLine) => lines.push(`> ${escapeText(noteLine)}`));
      }
      lines.push("");
    });
  });

  return `${lines.join("\n").trim()}\n`;
}

function matchField(trimmed: string, label: string): string | null {
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  const colon = rest.match(/^\s*[:：]\s*([\s\S]*)$/);
  return colon ? colon[1] : null;
}

function parseCharacterNames(value: string): string[] {
  return value
    .split("、")
    .map((name) => unescapeText(name).trim())
    .filter(Boolean);
}

interface WorkingBlock {
  id?: string;
  actIndex: number;
  title: string;
  summaryLines: string[];
  summaryDone: boolean;
  theory: string;
  emotion: number;
  characterNames: string[];
  notesLines: string[];
}

export function parseLinearCanvasDocument(markdown: string): {
  doc: ParsedCanvasDocument;
  issues: CanvasDocumentParseIssue[];
} {
  const issues: CanvasDocumentParseIssue[] = [];
  const doc: ParsedCanvasDocument = { acts: [], blocks: [] };

  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");

  let sawTitle = false;
  let firstActSeen = false;
  let currentActIndex: number | null = null;
  let currentBlock: WorkingBlock | null = null;
  const loglineParts: string[] = [];

  const flushBlock = () => {
    if (!currentBlock) return;
    doc.blocks.push({
      id: currentBlock.id,
      actIndex: currentBlock.actIndex,
      title: currentBlock.title,
      summary: currentBlock.summaryLines.join("\n"),
      theory: currentBlock.theory,
      emotion: currentBlock.emotion,
      characterNames: currentBlock.characterNames,
      notes: currentBlock.notesLines.join("\n")
    });
    currentBlock = null;
  };

  for (const line of rawLines) {
    const trimmed = line.trim();

    const blockHeader = trimmed.match(/^###\s+(.*)$/);
    const actHeader = !blockHeader ? trimmed.match(/^##\s+(.*)$/) : null;
    const titleHeader = !blockHeader && !actHeader ? trimmed.match(/^#\s+(.*)$/) : null;

    if (titleHeader) {
      doc.logline = undefined;
      sawTitle = true;
      continue;
    }

    if (actHeader) {
      flushBlock();
      firstActSeen = true;
      const headerText = actHeader[1];
      const marker = headerText.match(/<!--act:(\d+)-->/);
      const withoutMarker = headerText.replace(/<!--act:\d+-->/, "").trim();
      const titlePart = withoutMarker.match(/^ACT\s+\d+\s*·\s*([\s\S]*)$/);
      const actTitle = unescapeText((titlePart ? titlePart[1] : withoutMarker).trim());
      if (!marker) {
        issues.push({ message: `幕「${actTitle}」缺少 <!--act:N--> 标记` });
        currentActIndex = doc.acts.length;
      } else {
        currentActIndex = Number(marker[1]);
      }
      doc.acts.push({ index: currentActIndex, title: actTitle });
      continue;
    }

    if (blockHeader) {
      flushBlock();
      const headerText = blockHeader[1];
      const marker = headerText.match(/<!--block:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--block:[^>]*-->/, "").trim();
      const blockTitle = unescapeText(withoutMarker);
      const blockId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      let actIndex = currentActIndex ?? 0;
      if (currentActIndex === null) {
        issues.push({ message: `剧情块「${blockTitle}」没有所属幕` });
        actIndex = 0;
      }
      currentBlock = {
        id: blockId,
        actIndex,
        title: blockTitle,
        summaryLines: [],
        summaryDone: false,
        theory: "",
        emotion: 0,
        characterNames: [],
        notesLines: []
      };
      continue;
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      if (currentBlock) {
        currentBlock.summaryDone = true;
        currentBlock.notesLines.push(unescapeText(quoteMatch[1]));
      } else if (!firstActSeen) {
        loglineParts.push(unescapeText(quoteMatch[1]));
      }
      continue;
    }

    if (currentBlock) {
      const beat = matchField(trimmed, FIELD_BEAT);
      if (beat !== null) {
        currentBlock.summaryDone = true;
        currentBlock.theory = unescapeText(beat.trim());
        continue;
      }
      const characters = matchField(trimmed, FIELD_CHARACTERS);
      if (characters !== null) {
        currentBlock.summaryDone = true;
        currentBlock.characterNames = parseCharacterNames(characters);
        continue;
      }
      const emotion = matchField(trimmed, FIELD_EMOTION);
      if (emotion !== null) {
        currentBlock.summaryDone = true;
        currentBlock.emotion = clampEmotion(Number(emotion.trim()));
        continue;
      }
    }

    if (currentBlock === null && currentActIndex !== null) {
      const subtitle = matchField(trimmed, FIELD_SUBTITLE);
      if (subtitle !== null) {
        const act = doc.acts[doc.acts.length - 1];
        if (act) act.subtitle = unescapeText(subtitle.trim());
        continue;
      }
      const duty = matchField(trimmed, FIELD_DUTY);
      if (duty !== null) {
        const act = doc.acts[doc.acts.length - 1];
        if (act) act.description = unescapeText(duty.trim());
        continue;
      }
    }

    if (!trimmed) continue;

    if (currentBlock && !currentBlock.summaryDone) {
      currentBlock.summaryLines.push(unescapeText(line));
    }
  }

  flushBlock();

  if (!sawTitle) {
    issues.push({ message: "文档缺少作品标题（应以 # 开头）" });
  }

  if (loglineParts.length) {
    doc.logline = loglineParts.join("\n");
  }

  return { doc, issues };
}
