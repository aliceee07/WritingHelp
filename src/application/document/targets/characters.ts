import type { DocumentIssue, DocumentTarget } from "../framework";
import { registerDocumentTarget } from "../framework";
import { rejectUnsafeDocumentId } from "../external-id-validation";
import { escapeDocumentText, unescapeDocumentText } from "../document-text";
import type { Character, GameProject, Project, WorkspaceDocument } from "../../../domain/types";

export interface ParsedCharacterEntry {
  id?: string;
  name: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
}

export interface ParsedCharactersDocument {
  characters: ParsedCharacterEntry[];
}

export type CharactersProjectKind = "story" | "game";

export interface CharactersDocumentContext {
  projectId: string;
  projectKind: CharactersProjectKind;
}

const TITLE = "角色";
const DEFAULT_CHARACTER_COLORS = ["#4e83c7", "#e56f56", "#7458d8", "#769616", "#c39a38", "#3f8f78"];
const FIELD_ROLE = "定位";
const FIELD_GOAL = "外在目标";
const FIELD_CONFLICT = "内在冲突";
const FIELD_ARC = "人物弧光";

function matchField(trimmed: string, label: string): string | null {
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  const colon = rest.match(/^\s*[:：]\s*([\s\S]*)$/);
  return colon ? colon[1] : null;
}

function resolveCharacterProject(
  document: WorkspaceDocument,
  context: CharactersDocumentContext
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

export function serializeCharactersDocument(project: Project | GameProject): string {
  const lines: string[] = [`# ${TITLE}`, ""];

  project.characters.forEach((character) => {
    lines.push(`## ${escapeDocumentText(character.name)} <!--char:${character.id}-->`);
    lines.push(`${FIELD_ROLE}: ${escapeDocumentText(character.role)}`);
    lines.push(`${FIELD_GOAL}: ${escapeDocumentText(character.goal)}`);
    lines.push(`${FIELD_CONFLICT}: ${escapeDocumentText(character.conflict)}`);
    lines.push(`${FIELD_ARC}: ${escapeDocumentText(character.arc)}`);
    lines.push("");
  });

  return `${lines.join("\n").trim()}\n`;
}

interface WorkingCharacter {
  id?: string;
  name: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
}

export function parseCharactersDocument(markdown: string): {
  doc: ParsedCharactersDocument;
  issues: DocumentIssue[];
} {
  const issues: DocumentIssue[] = [];
  const doc: ParsedCharactersDocument = { characters: [] };

  const rawLines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");

  let sawTitle = false;
  let currentCharacter: WorkingCharacter | null = null;

  const flushCharacter = () => {
    if (!currentCharacter) return;
    doc.characters.push({ ...currentCharacter });
    currentCharacter = null;
  };

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const line = rawLines[lineIndex];
    const lineNumber = lineIndex + 1;
    const trimmed = line.trim();

    const characterHeader = trimmed.match(/^##\s+(.*)$/);
    const titleHeader = !characterHeader ? trimmed.match(/^#\s+(.*)$/) : null;

    if (titleHeader) {
      flushCharacter();
      const titleText = unescapeDocumentText(titleHeader[1].trim());
      if (titleText !== TITLE) {
        issues.push({ message: `文档标题应为「${TITLE}」（当前为「${titleText}」）`, line: lineNumber });
      }
      sawTitle = true;
      continue;
    }

    if (characterHeader) {
      flushCharacter();
      const headerText = characterHeader[1];
      const marker = headerText.match(/<!--char:([^>]*)-->/);
      const withoutMarker = headerText.replace(/<!--char:[^>]*-->/, "").trim();
      const characterName = unescapeDocumentText(withoutMarker);
      if (!characterName) {
        issues.push({ message: "角色小节缺少名称", line: lineNumber });
      }
      const characterId = marker && marker[1].trim() ? marker[1].trim() : undefined;
      if (
        characterId &&
        !rejectUnsafeDocumentId(characterId, "角色 ID", lineNumber, issues)
      ) {
        continue;
      }
      currentCharacter = {
        id: characterId,
        name: characterName,
        role: "",
        goal: "",
        conflict: "",
        arc: ""
      };
      continue;
    }

    if (!trimmed) continue;

    const role = matchField(trimmed, FIELD_ROLE);
    if (role !== null) {
      if (!currentCharacter) {
        issues.push({ message: `「${FIELD_ROLE}」字段没有所属角色小节`, line: lineNumber });
        continue;
      }
      currentCharacter.role = unescapeDocumentText(role.trim());
      continue;
    }

    const goal = matchField(trimmed, FIELD_GOAL);
    if (goal !== null) {
      if (!currentCharacter) {
        issues.push({ message: `「${FIELD_GOAL}」字段没有所属角色小节`, line: lineNumber });
        continue;
      }
      currentCharacter.goal = unescapeDocumentText(goal.trim());
      continue;
    }

    const conflict = matchField(trimmed, FIELD_CONFLICT);
    if (conflict !== null) {
      if (!currentCharacter) {
        issues.push({ message: `「${FIELD_CONFLICT}」字段没有所属角色小节`, line: lineNumber });
        continue;
      }
      currentCharacter.conflict = unescapeDocumentText(conflict.trim());
      continue;
    }

    const arc = matchField(trimmed, FIELD_ARC);
    if (arc !== null) {
      if (!currentCharacter) {
        issues.push({ message: `「${FIELD_ARC}」字段没有所属角色小节`, line: lineNumber });
        continue;
      }
      currentCharacter.arc = unescapeDocumentText(arc.trim());
      continue;
    }

    if (trimmed.startsWith("#")) {
      issues.push({ message: "无法识别的标题层级", line: lineNumber });
      continue;
    }

    issues.push({ message: "无法识别的行内容", line: lineNumber });
  }

  flushCharacter();

  if (!sawTitle) {
    issues.push({ message: `文档缺少「# ${TITLE}」标题`, line: 1 });
  }

  return { doc, issues };
}

function applyCharactersDocument(
  workspaceDoc: WorkspaceDocument,
  context: CharactersDocumentContext,
  doc: ParsedCharactersDocument
): WorkspaceDocument {
  const now = new Date().toISOString();
  const project = resolveCharacterProject(workspaceDoc, context);
  const existingById = new Map(project.characters.map((character) => [character.id, character]));

  let newCounter = 0;
  const nextCharacters: Character[] = [];

  doc.characters.forEach((entry) => {
    const existing = entry.id ? existingById.get(entry.id) : undefined;

    if (existing) {
      nextCharacters.push({
        ...existing,
        name: entry.name,
        role: entry.role,
        goal: entry.goal,
        conflict: entry.conflict,
        arc: entry.arc
      });
      return;
    }

    const id = `character-${Date.now().toString(36)}-${(newCounter += 1)}-${Math.random().toString(36).slice(2, 8)}`;
    const name = entry.name.trim() || "未命名角色";
    nextCharacters.push({
      id,
      name,
      short: name.charAt(0) || "角",
      color: DEFAULT_CHARACTER_COLORS[nextCharacters.length % DEFAULT_CHARACTER_COLORS.length],
      role: entry.role,
      goal: entry.goal,
      conflict: entry.conflict,
      arc: entry.arc
    });
  });

  project.characters = nextCharacters;
  project.updatedAt = now;

  return workspaceDoc;
}

export const charactersTarget: DocumentTarget<ParsedCharactersDocument, CharactersDocumentContext> =
  {
    kind: "characters",
    serialize(workspaceDoc, context) {
      const project = resolveCharacterProject(workspaceDoc, context);
      return serializeCharactersDocument(project);
    },
    parse(markdown, _context?) {
      return parseCharactersDocument(markdown);
    },
    apply(workspaceDoc, context, doc) {
      return applyCharactersDocument(workspaceDoc, context, doc);
    }
  };

registerDocumentTarget(charactersTarget);
