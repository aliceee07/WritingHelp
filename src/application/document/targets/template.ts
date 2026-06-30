import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import type { WorkspaceDocument, WorkspaceTemplate } from "../../../domain/types";

export interface ParsedTemplateEntry {
  id?: string;
  name: string;
  content: string;
}

export interface ParsedTemplateDocument {
  templates: ParsedTemplateEntry[];
}

export interface TemplateDocumentContext {
  templateId?: string;
}

const DOC_TITLE = "模板";
const MARKER_PREFIX = "<!--template:";

const STRUCTURAL_PREFIX = /^#/;

function escapeContentLine(line: string): string {
  const escaped = String(line).replaceAll("\\", "\\\\").replaceAll("<!--", "<\\!--");
  return STRUCTURAL_PREFIX.test(escaped) ? `\\${escaped}` : escaped;
}

function serializeContentLines(content: string): string[] {
  return String(content)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => escapeContentLine(line));
}

function templatesOf(document: WorkspaceDocument): WorkspaceTemplate[] {
  return Array.isArray(document.templates) ? document.templates : [];
}

function templateById(document: WorkspaceDocument, templateId: string): WorkspaceTemplate {
  const template = templatesOf(document).find((candidate) => candidate.id === templateId);
  if (!template) throw new Error(`模板 ${templateId} 不存在`);
  return template;
}

export function serializeTemplateContent(template: WorkspaceTemplate): string {
  return String(template.content ?? "").replace(/\r\n?/g, "\n");
}

export function serializeTemplatesDocument(templates: WorkspaceTemplate[]): string {
  const lines: string[] = [`# ${DOC_TITLE}`, ""];

  templates.forEach((template) => {
    lines.push(`## ${escapeDocumentText(template.name)} ${MARKER_PREFIX}${template.id}-->`);
    lines.push("");
    if (template.content) {
      serializeContentLines(template.content).forEach((contentLine) => lines.push(contentLine));
    }
    lines.push("");
  });

  return `${lines.join("\n").trim()}\n`;
}

interface WorkingTemplate {
  id?: string;
  name: string;
  awaitingContent: boolean;
  contentLines: string[];
}

function parseSingleTemplateContent(markdown: string): {
  doc: ParsedTemplateDocument;
  issues: DocumentIssue[];
} {
  return {
    doc: {
      templates: [{ name: "", content: String(markdown ?? "").replace(/\r\n?/g, "\n") }]
    },
    issues: []
  };
}

export function parseTemplateDocument(
  markdown: string,
  context?: TemplateDocumentContext
): {
  doc: ParsedTemplateDocument;
  issues: DocumentIssue[];
} {
  if (context?.templateId) {
    return parseSingleTemplateContent(markdown);
  }

  const issues: DocumentIssue[] = [];
  const doc: ParsedTemplateDocument = { templates: [] };
  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");

  let sawTitle = false;
  let currentTemplate: WorkingTemplate | null = null;

  const flushTemplate = () => {
    if (!currentTemplate) return;
    while (currentTemplate.contentLines.length > 0 && currentTemplate.contentLines.at(-1) === "") {
      currentTemplate.contentLines.pop();
    }
    doc.templates.push({
      id: currentTemplate.id,
      name: currentTemplate.name,
      content: currentTemplate.contentLines.join("\n")
    });
    currentTemplate = null;
  };

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    const templateHeader = trimmed.match(/^##\s+(.*)$/);
    const titleHeader = !templateHeader ? trimmed.match(/^#\s+(.*)$/) : null;

    if (titleHeader) {
      flushTemplate();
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

    if (templateHeader) {
      flushTemplate();
      const headerText = templateHeader[1];
      const marker = headerText.match(/<!--template:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--template:[^>]*-->/, "").trim();
      const templateName = unescapeDocumentText(withoutMarker);
      const templateId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      currentTemplate = {
        id: templateId,
        name: templateName,
        awaitingContent: true,
        contentLines: []
      };
      continue;
    }

    if (currentTemplate) {
      if (currentTemplate.awaitingContent && !trimmed) {
        currentTemplate.awaitingContent = false;
        continue;
      }
      currentTemplate.awaitingContent = false;
      currentTemplate.contentLines.push(unescapeDocumentText(line));
      continue;
    }

    if (trimmed) {
      issues.push({ message: "正文内容必须在模板小节（##）内", line: lineNumber });
    }
  }

  flushTemplate();

  if (!sawTitle) {
    issues.push({ message: `文档缺少标题（应以 # ${DOC_TITLE} 开头）`, line: 1 });
  }

  return { doc, issues };
}

function applySingleTemplateContent(
  workspaceDoc: WorkspaceDocument,
  templateId: string,
  parsed: ParsedTemplateDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const template = templateById(workspaceDoc, templateId);
  const entry = parsed.templates[0];
  template.content = entry?.content ?? "";
  template.updatedAt = now;
  return workspaceDoc;
}

function applyTemplatesDocument(
  workspaceDoc: WorkspaceDocument,
  parsed: ParsedTemplateDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const templatesById = new Map(templatesOf(workspaceDoc).map((template) => [template.id, template]));

  const nextTemplates: WorkspaceTemplate[] = [];
  let newTemplateCounter = 0;

  parsed.templates.forEach((entry) => {
    const existing = entry.id ? templatesById.get(entry.id) : undefined;

    if (existing) {
      existing.name = entry.name.trim() || existing.name;
      existing.content = entry.content;
      existing.updatedAt = now;
      nextTemplates.push(existing);
      return;
    }

    const id =
      entry.id ||
      `template-${Date.now().toString(36)}-${(newTemplateCounter += 1)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
    const template: WorkspaceTemplate = {
      id,
      name: entry.name.trim() || "未命名模板",
      summary: "",
      content: entry.content,
      createdAt: now,
      updatedAt: now
    };
    nextTemplates.push(template);
  });

  workspaceDoc.templates = nextTemplates;
  return workspaceDoc;
}

export const templateTarget: DocumentTarget<ParsedTemplateDocument, TemplateDocumentContext> = {
  kind: "template",
  serialize(workspaceDoc, context) {
    if (context.templateId) {
      const template = templateById(workspaceDoc, context.templateId);
      return serializeTemplateContent(template);
    }
    return serializeTemplatesDocument(templatesOf(workspaceDoc));
  },
  parse(markdown, context) {
    return parseTemplateDocument(markdown, context);
  },
  apply(workspaceDoc, context, doc) {
    if (context.templateId) {
      return applySingleTemplateContent(workspaceDoc, context.templateId, doc);
    }
    return applyTemplatesDocument(workspaceDoc, doc);
  }
};

registerDocumentTarget(templateTarget);
