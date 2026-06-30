import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import type { Note, Project, WorkspaceDocument } from "../../../domain/types";

export interface ParsedNoteEntry {
  id?: string;
  title: string;
  category: string;
  content: string;
}

export interface ParsedNotesDocument {
  notes: ParsedNoteEntry[];
}

export interface NotesDocumentContext {
  projectId: string;
}

const DOC_TITLE = "笔记";
const FIELD_CATEGORY = "分类";

const STRUCTURAL_PREFIX = new RegExp(`^(#|${FIELD_CATEGORY})`);

function escapeContentLine(line: string): string {
  const escaped = String(line).replaceAll("\\", "\\\\").replaceAll("<!--", "<\\!--");
  return STRUCTURAL_PREFIX.test(escaped) ? `\\${escaped}` : escaped;
}

function serializeContent(content: string): string[] {
  return String(content)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => escapeContentLine(line));
}

function projectById(document: WorkspaceDocument, projectId: string): Project {
  const project = document.projects.find((candidate) => candidate.id === projectId);
  if (!project) throw new Error(`作品 ${projectId} 不存在`);
  return project;
}

function matchField(trimmed: string, label: string): string | null {
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  const colon = rest.match(/^\s*[:：]\s*([\s\S]*)$/);
  return colon ? colon[1] : null;
}

export function serializeNotesDocument(project: Project): string {
  const lines: string[] = [`# ${DOC_TITLE}`, ""];

  project.notes.forEach((note) => {
    lines.push(`## ${escapeDocumentText(note.title)} <!--note:${note.id}-->`);
    lines.push(`${FIELD_CATEGORY}: ${escapeDocumentText(note.category)}`);
    lines.push("");
    if (note.content) {
      serializeContent(note.content).forEach((contentLine) => lines.push(contentLine));
    }
    lines.push("");
  });

  return `${lines.join("\n").trim()}\n`;
}

interface WorkingNote {
  id?: string;
  title: string;
  category: string;
  categorySet: boolean;
  awaitingContent: boolean;
  contentLines: string[];
}

export function parseNotesDocument(markdown: string): {
  doc: ParsedNotesDocument;
  issues: DocumentIssue[];
} {
  const issues: DocumentIssue[] = [];
  const doc: ParsedNotesDocument = { notes: [] };

  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");

  let sawTitle = false;
  let currentNote: WorkingNote | null = null;

  const flushNote = () => {
    if (!currentNote) return;
    while (currentNote.contentLines.length > 0 && currentNote.contentLines.at(-1) === "") {
      currentNote.contentLines.pop();
    }
    doc.notes.push({
      id: currentNote.id,
      title: currentNote.title,
      category: currentNote.category,
      content: currentNote.contentLines.join("\n")
    });
    currentNote = null;
  };

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    const noteHeader = trimmed.match(/^##\s+(.*)$/);
    const titleHeader = !noteHeader ? trimmed.match(/^#\s+(.*)$/) : null;

    if (titleHeader) {
      flushNote();
      sawTitle = true;
      const titleText = unescapeDocumentText(titleHeader[1].trim());
      if (titleText !== DOC_TITLE) {
        issues.push({
          message: `文档标题应为「${DOC_TITLE}」，当前为「${titleText}」`,
          line: lineNumber
        });
      }
      continue;
    }

    if (noteHeader) {
      flushNote();
      const headerText = noteHeader[1];
      const marker = headerText.match(/<!--note:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--note:[^>]*-->/, "").trim();
      const noteTitle = unescapeDocumentText(withoutMarker);
      const noteId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      currentNote = {
        id: noteId,
        title: noteTitle,
        category: "",
        categorySet: false,
        awaitingContent: false,
        contentLines: []
      };
      continue;
    }

    if (currentNote) {
      const category = matchField(trimmed, FIELD_CATEGORY);
      if (category !== null) {
        currentNote.category = unescapeDocumentText(category.trim());
        currentNote.categorySet = true;
        currentNote.awaitingContent = true;
        continue;
      }

      if (!currentNote.categorySet && trimmed) {
        issues.push({
          message: `笔记「${currentNote.title}」缺少「${FIELD_CATEGORY}:」字段行`,
          line: lineNumber
        });
        currentNote.categorySet = true;
        currentNote.awaitingContent = false;
      }

      if (currentNote.categorySet) {
        if (currentNote.awaitingContent && !trimmed) {
          currentNote.awaitingContent = false;
          continue;
        }
        currentNote.awaitingContent = false;
        currentNote.contentLines.push(unescapeDocumentText(line));
      }
      continue;
    }

    if (trimmed) {
      issues.push({ message: "正文内容必须在笔记小节（##）内", line: lineNumber });
    }
  }

  flushNote();

  if (!sawTitle) {
    issues.push({ message: `文档缺少标题（应以 # ${DOC_TITLE} 开头）`, line: 1 });
  }

  return { doc, issues };
}

function applyNotesDocument(
  workspaceDoc: WorkspaceDocument,
  context: NotesDocumentContext,
  parsed: ParsedNotesDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const project = projectById(workspaceDoc, context.projectId);
  const notesById = new Map(project.notes.map((note) => [note.id, note]));

  const nextNotes: Note[] = [];
  let newNoteCounter = 0;

  parsed.notes.forEach((entry) => {
    const existing = entry.id ? notesById.get(entry.id) : undefined;

    if (existing) {
      existing.title = entry.title;
      existing.category = entry.category;
      existing.content = entry.content;
      nextNotes.push(existing);
    } else {
      const id =
        entry.id ||
        `note-${Date.now().toString(36)}-${(newNoteCounter += 1)}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;
      const note: Note = {
        id,
        title: entry.title,
        category: entry.category,
        content: entry.content,
        pinned: false,
        updatedAt: now
      };
      nextNotes.push(note);
    }
  });

  project.notes = nextNotes;
  project.updatedAt = now;

  return workspaceDoc;
}

export const notesTarget: DocumentTarget<ParsedNotesDocument, NotesDocumentContext> = {
  kind: "notes",
  serialize(workspaceDoc, context) {
    const project = projectById(workspaceDoc, context.projectId);
    return serializeNotesDocument(project);
  },
  parse(markdown, _context?) {
    return parseNotesDocument(markdown);
  },
  apply(workspaceDoc, context, doc) {
    return applyNotesDocument(workspaceDoc, context, doc);
  }
};

registerDocumentTarget(notesTarget);
