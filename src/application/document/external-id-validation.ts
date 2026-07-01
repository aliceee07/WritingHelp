import { assertSecureEntityId } from "../../domain/identity/entity-id";
import type { DocumentIssue } from "./framework";

export function rejectUnsafeDocumentId(
  id: string | undefined,
  label: string,
  line: number,
  issues: DocumentIssue[]
): boolean {
  if (!id) return true;
  try {
    assertSecureEntityId(id, label);
    return true;
  } catch (error) {
    issues.push({
      line,
      message: error instanceof Error ? error.message : `${label} 无效`
    });
    return false;
  }
}
