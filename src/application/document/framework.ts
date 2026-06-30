import type { WorkspaceDocument } from "../../domain/types";

export interface DocumentIssue {
  message: string;
  line: number;
}

export interface DocumentTarget<TDoc = unknown, TContext = unknown> {
  readonly kind: string;
  serialize(workspaceDoc: WorkspaceDocument, context: TContext): string;
  parse(markdown: string, context?: TContext): { doc: TDoc; issues: DocumentIssue[] };
  apply(workspaceDoc: WorkspaceDocument, context: TContext, doc: TDoc): WorkspaceDocument;
}

const registry = new Map<string, DocumentTarget>();

export function registerDocumentTarget(target: DocumentTarget): void {
  registry.set(target.kind, target);
}

export function getDocumentTarget(kind: string): DocumentTarget | undefined {
  return registry.get(kind);
}

export function requireDocumentTarget(kind: string): DocumentTarget {
  const target = registry.get(kind);
  if (!target) throw new Error(`未知文档目标类型：${kind}`);
  return target;
}
