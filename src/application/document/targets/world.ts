import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import type { GameProject, WorldEra, WorldEvent, WorkspaceDocument } from "../../../domain/types";

export interface ParsedWorldDocument {
  overview: string;
  historySummary: string;
  eras: Array<{
    id?: string;
    title: string;
    period: string;
    summary: string;
    events: Array<{
      id?: string;
      title: string;
      time: string;
      description: string;
    }>;
  }>;
}

export interface WorldDocumentContext {
  projectId: string;
}

const FIELD_PERIOD = "时期";
const FIELD_ERA_SUMMARY = "概述";
const FIELD_TIME = "时间";
const FIELD_DESCRIPTION = "描述";

function matchField(trimmed: string, label: string): string | null {
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  const colon = rest.match(/^\s*[:：]\s*([\s\S]*)$/);
  return colon ? colon[1] : null;
}

function gameProjectById(document: WorkspaceDocument, projectId: string): GameProject {
  const project = document.gameProjects.find((candidate) => candidate.id === projectId);
  if (!project) throw new Error(`游戏项目 ${projectId} 不存在`);
  return project;
}

function serializeBodyParagraphs(text: string): string[] {
  const normalized = String(text ?? "").replace(/\r\n?/g, "\n");
  if (!normalized.trim()) return [];
  return normalized.split("\n").map((line) => escapeDocumentText(line));
}

export function serializeWorldDocument(project: GameProject): string {
  const world = project.game.world;
  const lines: string[] = ["# 世界观", ""];

  serializeBodyParagraphs(world.overview).forEach((line) => lines.push(line));
  lines.push("", "## 历史概述", "");

  serializeBodyParagraphs(world.history.summary).forEach((line) => lines.push(line));
  lines.push("");

  world.history.eras.forEach((era) => {
    lines.push(`## 纪元：${escapeDocumentText(era.title)} <!--era:${era.id}-->`);
    lines.push(`${FIELD_PERIOD}: ${escapeDocumentText(era.period)}`);
    lines.push(`${FIELD_ERA_SUMMARY}: ${escapeDocumentText(era.summary)}`);
    lines.push("");

    era.events.forEach((event) => {
      lines.push(`### 事件：${escapeDocumentText(event.title)} <!--event:${event.id}-->`);
      lines.push(`${FIELD_TIME}: ${escapeDocumentText(event.time)}`);
      lines.push(`${FIELD_DESCRIPTION}: ${escapeDocumentText(event.description)}`);
      lines.push("");
    });
  });

  return `${lines.join("\n").trim()}\n`;
}

interface WorkingEvent {
  id?: string;
  title: string;
  time: string;
  description: string;
}

interface WorkingEra {
  id?: string;
  title: string;
  period: string;
  summary: string;
  events: WorkingEvent[];
}

export function parseWorldDocument(markdown: string): {
  doc: ParsedWorldDocument;
  issues: DocumentIssue[];
} {
  const issues: DocumentIssue[] = [];
  const doc: ParsedWorldDocument = {
    overview: "",
    historySummary: "",
    eras: []
  };

  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");

  let sawWorldTitle = false;
  let sawHistoryHeader = false;
  let section: "overview" | "history" | "era" | "event" | null = null;
  const overviewLines: string[] = [];
  const historyLines: string[] = [];
  let currentEra: WorkingEra | null = null;
  let currentEvent: WorkingEvent | null = null;

  const flushEvent = () => {
    if (!currentEvent || !currentEra) return;
    currentEra.events.push(currentEvent);
    currentEvent = null;
  };

  const flushEra = () => {
    flushEvent();
    if (!currentEra) return;
    doc.eras.push({
      id: currentEra.id,
      title: currentEra.title,
      period: currentEra.period,
      summary: currentEra.summary,
      events: currentEra.events
    });
    currentEra = null;
  };

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    const eventHeader = trimmed.match(/^###\s+事件[：:]\s*(.*)$/);
    const eraHeader = !eventHeader ? trimmed.match(/^##\s+纪元[：:]\s*(.*)$/) : null;
    const historyHeader =
      !eventHeader && !eraHeader ? trimmed.match(/^##\s+历史概述\s*$/) : null;
    const worldHeader =
      !eventHeader && !eraHeader && !historyHeader ? trimmed.match(/^#\s+世界观\s*$/) : null;

    if (worldHeader) {
      sawWorldTitle = true;
      section = "overview";
      continue;
    }

    if (historyHeader) {
      sawHistoryHeader = true;
      section = "history";
      continue;
    }

    if (eraHeader) {
      flushEra();
      section = "era";
      const headerText = eraHeader[1];
      const marker = headerText.match(/<!--era:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--era:[^>]*-->/, "").trim();
      const eraTitle = unescapeDocumentText(withoutMarker);
      const eraId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      currentEra = {
        id: eraId,
        title: eraTitle,
        period: "",
        summary: "",
        events: []
      };
      continue;
    }

    if (eventHeader) {
      flushEvent();
      if (!currentEra) {
        issues.push({
          message: `事件「${unescapeDocumentText(eventHeader[1].replace(/<!--event:[^>]*-->/, "").trim())}」没有所属纪元`,
          line: lineNumber
        });
        section = "event";
        continue;
      }
      section = "event";
      const headerText = eventHeader[1];
      const marker = headerText.match(/<!--event:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--event:[^>]*-->/, "").trim();
      const eventTitle = unescapeDocumentText(withoutMarker);
      const eventId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      currentEvent = {
        id: eventId,
        title: eventTitle,
        time: "",
        description: ""
      };
      continue;
    }

    if (!trimmed) continue;

    if (section === "overview") {
      overviewLines.push(unescapeDocumentText(line));
      continue;
    }

    if (section === "history") {
      historyLines.push(unescapeDocumentText(line));
      continue;
    }

    if (section === "era" && currentEra && !currentEvent) {
      const period = matchField(trimmed, FIELD_PERIOD);
      if (period !== null) {
        currentEra.period = unescapeDocumentText(period.trim());
        continue;
      }
      const summary = matchField(trimmed, FIELD_ERA_SUMMARY);
      if (summary !== null) {
        currentEra.summary = unescapeDocumentText(summary.trim());
        continue;
      }
    }

    if (section === "event" && currentEvent) {
      const time = matchField(trimmed, FIELD_TIME);
      if (time !== null) {
        currentEvent.time = unescapeDocumentText(time.trim());
        continue;
      }
      const description = matchField(trimmed, FIELD_DESCRIPTION);
      if (description !== null) {
        currentEvent.description = unescapeDocumentText(description.trim());
        continue;
      }
    }
  }

  flushEra();

  if (!sawWorldTitle) {
    issues.push({ message: "文档缺少世界观标题（应以 # 世界观 开头）", line: 1 });
  }

  if (sawWorldTitle && !sawHistoryHeader && doc.eras.length === 0 && historyLines.length === 0) {
    // History header is optional when there is no era content; overview-only docs are valid.
  }

  doc.overview = overviewLines.join("\n");
  doc.historySummary = historyLines.join("\n");

  return { doc, issues };
}

function applyWorldDocument(
  workspaceDoc: WorkspaceDocument,
  context: WorldDocumentContext,
  parsed: ParsedWorldDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const project = gameProjectById(workspaceDoc, context.projectId);
  const world = project.game.world;

  world.overview = parsed.overview;
  world.history.summary = parsed.historySummary;

  const erasById = new Map(world.history.eras.map((era) => [era.id, era]));
  const nextEras: WorldEra[] = [];
  let newEraCounter = 0;
  let newEventCounter = 0;

  parsed.eras.forEach((eraEntry) => {
    let era: WorldEra | undefined = eraEntry.id ? erasById.get(eraEntry.id) : undefined;

    if (era) {
      era.title = eraEntry.title;
      era.period = eraEntry.period;
      era.summary = eraEntry.summary;
    } else {
      const id = `era-${Date.now().toString(36)}-${(newEraCounter += 1)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      era = {
        id,
        title: eraEntry.title,
        period: eraEntry.period,
        summary: eraEntry.summary,
        events: []
      };
    }

    const eventsById = new Map(era.events.map((event) => [event.id, event]));
    const nextEvents: WorldEvent[] = [];

    eraEntry.events.forEach((eventEntry) => {
      let event: WorldEvent | undefined = eventEntry.id ? eventsById.get(eventEntry.id) : undefined;

      if (event) {
        event.title = eventEntry.title;
        event.time = eventEntry.time;
        event.description = eventEntry.description;
      } else {
        const id = `event-${Date.now().toString(36)}-${(newEventCounter += 1)}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;
        event = {
          id,
          title: eventEntry.title,
          time: eventEntry.time,
          description: eventEntry.description
        };
      }

      nextEvents.push(event);
    });

    era.events = nextEvents;
    nextEras.push(era);
  });

  world.history.eras = nextEras;
  project.updatedAt = now;

  return workspaceDoc;
}

export const worldTarget: DocumentTarget<ParsedWorldDocument, WorldDocumentContext> = {
  kind: "world",
  serialize(workspaceDoc, context) {
    const project = gameProjectById(workspaceDoc, context.projectId);
    return serializeWorldDocument(project);
  },
  parse(markdown, _context?) {
    return parseWorldDocument(markdown);
  },
  apply(workspaceDoc, context, doc) {
    return applyWorldDocument(workspaceDoc, context, doc);
  }
};

registerDocumentTarget(worldTarget);
