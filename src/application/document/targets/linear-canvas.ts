import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { rejectUnsafeDocumentId } from "../external-id-validation";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import {
  clampEmotion,
  resolveCharacterNames,
  sortedLinearPlacements
} from "../narrative-helpers";
import type {
  GameProject,
  LinearCanvas,
  LinearPlacement,
  Project,
  StoryBlock,
  WorkspaceDocument
} from "../../../domain/types";

export interface ParsedCanvasDocument {
  projectName?: string;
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
  line: number;
}

export type LinearCanvasProjectKind = "story" | "game";

export interface LinearCanvasDocumentContext {
  projectId: string;
  canvasId: string;
  projectKind?: LinearCanvasProjectKind;
}

const FIELD_BEAT = "结构节拍";
const FIELD_CHARACTERS = "出场角色";
const FIELD_EMOTION = "情绪";
const FIELD_SUBTITLE = "副标题";
const FIELD_DUTY = "本幕职责";
const STRUCTURAL_PREFIX = new RegExp(
  `^(#|>|${FIELD_BEAT}|${FIELD_CHARACTERS}|${FIELD_EMOTION}|${FIELD_SUBTITLE}|${FIELD_DUTY})`
);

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

function resolveLinearCanvasProject(
  document: WorkspaceDocument,
  context: LinearCanvasDocumentContext
): Project | GameProject {
  if (context.projectKind === "game") {
    const project = document.gameProjects.find((candidate) => candidate.id === context.projectId);
    if (!project) throw new Error(`游戏项目 ${context.projectId} 不存在`);
    return project;
  }
  const project = document.projects.find((candidate) => candidate.id === context.projectId);
  if (!project) throw new Error(`作品 ${context.projectId} 不存在`);
  return project;
}

function linearCanvasById(
  document: WorkspaceDocument,
  context: LinearCanvasDocumentContext
): { project: Project | GameProject; canvas: LinearCanvas } {
  const project = resolveLinearCanvasProject(document, context);
  const canvas = project.canvases.find((candidate) => candidate.id === context.canvasId);
  if (!canvas) throw new Error(`画布 ${context.canvasId} 不存在`);
  if (canvas.type !== "linear") throw new Error("只有线性画布支持文档模式回写");
  return { project, canvas };
}

function ensureActCapacities(canvas: LinearCanvas) {
  const counts = Array.from({ length: canvas.acts.length }, () => 0);
  canvas.placements.forEach((placement) => {
    if (
      Number.isInteger(placement.act) &&
      placement.act >= 0 &&
      placement.act < counts.length
    ) {
      counts[placement.act] += 1;
    }
  });
  canvas.acts.forEach((act, index) => {
    act.capacity = Math.max(1, Number(act.capacity) || 1, counts[index]);
  });
}

export function serializeLinearCanvasDocument(
  project: Project | GameProject,
  canvas: LinearCanvas
): string {
  const lines: string[] = [`# ${escapeDocumentText(project.name)}`];
  if (project.logline && project.logline.trim()) {
    lines.push(`> ${escapeDocumentText(project.logline)}`);
  }
  lines.push("");

  const placements = sortedLinearPlacements(canvas.placements);

  canvas.acts.forEach((act, actIndex) => {
    const actNumber = String(actIndex + 1).padStart(2, "0");
    lines.push(`## ACT ${actNumber} · ${escapeDocumentText(act.title)} <!--act:${actIndex}-->`);
    if (act.subtitle && act.subtitle.trim()) {
      lines.push(`${FIELD_SUBTITLE}: ${escapeDocumentText(act.subtitle)}`);
    }
    if (act.description && act.description.trim()) {
      lines.push(`${FIELD_DUTY}: ${escapeDocumentText(act.description)}`);
    }
    lines.push("");

    const actPlacements = placements.filter((placement) => placement.act === actIndex);
    actPlacements.forEach((placement) => {
      const block = project.storyBlocks.find((candidate) => candidate.id === placement.blockId);
      if (!block) return;
      lines.push(`### ${escapeDocumentText(block.title)} <!--block:${block.id}-->`);
      lines.push("");
      if (block.summary && block.summary.trim()) {
        serializeSummary(block.summary).forEach((summaryLine) => lines.push(summaryLine));
        lines.push("");
      }
      const names = resolveCharacterNames(project, block.characters);
      lines.push(`${FIELD_BEAT}: ${escapeDocumentText(block.theory)}`);
      lines.push(`${FIELD_CHARACTERS}: ${names.map((name) => escapeDocumentText(name)).join("、")}`);
      lines.push(`${FIELD_EMOTION}: ${clampEmotion(block.emotion)}`);
      if (block.notes && block.notes.trim()) {
        lines.push("");
        String(block.notes)
          .split("\n")
          .forEach((noteLine) => lines.push(`> ${escapeDocumentText(noteLine)}`));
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
    .map((name) => unescapeDocumentText(name).trim())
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
  const issues: DocumentIssue[] = [];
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

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    const blockHeader = trimmed.match(/^###\s+(.*)$/);
    const actHeader = !blockHeader ? trimmed.match(/^##\s+(.*)$/) : null;
    const titleHeader =
      !blockHeader && !actHeader && trimmed !== "#"
        ? trimmed.match(/^#\s+(.*)$/)
        : null;

    if (titleHeader) {
      const title = unescapeDocumentText(titleHeader[1].trim());
      if (!title) {
        issues.push({ message: "作品标题不能为空", line: lineNumber });
      } else {
        doc.projectName = title;
      }
      doc.logline = undefined;
      sawTitle = true;
      continue;
    }

    if (!blockHeader && !actHeader && trimmed === "#") {
      issues.push({ message: "作品标题不能为空", line: lineNumber });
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
      const actTitle = unescapeDocumentText((titlePart ? titlePart[1] : withoutMarker).trim());
      if (!marker) {
        issues.push({ message: `幕「${actTitle}」缺少 <!--act:N--> 标记`, line: lineNumber });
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
      const blockTitle = unescapeDocumentText(withoutMarker);
      const blockId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      if (blockId && !rejectUnsafeDocumentId(blockId, "剧情块 ID", lineNumber, issues)) {
        continue;
      }
      let actIndex = currentActIndex ?? 0;
      if (currentActIndex === null) {
        issues.push({ message: `剧情块「${blockTitle}」没有所属幕`, line: lineNumber });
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
        currentBlock.notesLines.push(unescapeDocumentText(quoteMatch[1]));
      } else if (!firstActSeen) {
        loglineParts.push(unescapeDocumentText(quoteMatch[1]));
      }
      continue;
    }

    if (currentBlock) {
      const beat = matchField(trimmed, FIELD_BEAT);
      if (beat !== null) {
        currentBlock.summaryDone = true;
        currentBlock.theory = unescapeDocumentText(beat.trim());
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
        if (act) act.subtitle = unescapeDocumentText(subtitle.trim());
        continue;
      }
      const duty = matchField(trimmed, FIELD_DUTY);
      if (duty !== null) {
        const act = doc.acts[doc.acts.length - 1];
        if (act) act.description = unescapeDocumentText(duty.trim());
        continue;
      }
    }

    if (!trimmed) continue;

    if (currentBlock && !currentBlock.summaryDone) {
      currentBlock.summaryLines.push(unescapeDocumentText(line));
    }
  }

  flushBlock();

  if (!sawTitle) {
    issues.push({ message: "文档缺少作品标题（应以 # 开头）", line: 1 });
  }

  if (loglineParts.length) {
    doc.logline = loglineParts.join("\n");
  }

  return { doc, issues };
}

function applyLinearCanvasDocument(
  workspaceDoc: WorkspaceDocument,
  context: LinearCanvasDocumentContext,
  doc: ParsedCanvasDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const { project, canvas } = linearCanvasById(workspaceDoc, context);

  if (doc.projectName !== undefined) {
    project.name = doc.projectName;
  }
  project.logline = doc.logline ?? "";

  doc.acts.forEach((actEntry) => {
    const act = canvas.acts[actEntry.index];
    if (!act) return;
    if (actEntry.title !== undefined) act.title = actEntry.title;
    act.subtitle = actEntry.subtitle ?? "";
    act.description = actEntry.description ?? "";
  });

  const maxAct = canvas.acts.length - 1;
  const nameToId = new Map(project.characters.map((character) => [character.name, character.id]));
  const blocksById = new Map(project.storyBlocks.map((block) => [block.id, block]));
  const placementByBlockId = new Map(
    canvas.placements.map((placement) => [placement.blockId, placement])
  );

  const placements: LinearPlacement[] = [];
  let newBlockCounter = 0;

  doc.blocks.forEach((entry, order) => {
    const actIndex = Math.max(0, Math.min(maxAct, entry.actIndex));
    const characterIds: string[] = [];
    let hasUnknownName = false;
    entry.characterNames.forEach((name) => {
      const id = nameToId.get(name);
      if (id) {
        if (!characterIds.includes(id)) characterIds.push(id);
      } else if (name) {
        hasUnknownName = true;
      }
    });
    const characterDisplay = entry.characterNames.join("、");

    let block: StoryBlock | undefined = entry.id ? blocksById.get(entry.id) : undefined;

    if (block) {
      block.title = entry.title;
      block.summary = entry.summary;
      block.theory = entry.theory;
      block.emotion = entry.emotion;
      block.characters = characterIds;
      block.notes = entry.notes;
      if (hasUnknownName) block.characterDisplay = characterDisplay;
      else delete block.characterDisplay;
    } else {
      const id = `block-${Date.now().toString(36)}-${(newBlockCounter += 1)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      block = {
        id,
        title: entry.title,
        summary: entry.summary,
        characters: characterIds,
        emotion: entry.emotion,
        theory: entry.theory,
        notes: entry.notes
      };
      if (hasUnknownName) block.characterDisplay = characterDisplay;
      project.storyBlocks.push(block);
      blocksById.set(id, block);
    }

    const existingPlacement = placementByBlockId.get(block.id);
    placements.push({
      id:
        existingPlacement?.id ||
        `placement-${Date.now().toString(36)}-${order}-${Math.random().toString(36).slice(2, 8)}`,
      blockId: block.id,
      act: actIndex,
      order
    });
  });

  canvas.placements = placements;
  ensureActCapacities(canvas);
  canvas.updatedAt = now;
  project.updatedAt = now;

  return workspaceDoc;
}

export const linearCanvasTarget: DocumentTarget<ParsedCanvasDocument, LinearCanvasDocumentContext> =
  {
    kind: "linear-canvas",
    serialize(workspaceDoc, context) {
      const { project, canvas } = linearCanvasById(workspaceDoc, context);
      return serializeLinearCanvasDocument(project, canvas);
    },
    parse(markdown, _context?) {
      return parseLinearCanvasDocument(markdown);
    },
    apply(workspaceDoc, context, doc) {
      return applyLinearCanvasDocument(workspaceDoc, context, doc);
    }
  };

registerDocumentTarget(linearCanvasTarget);
