export interface ExternalParseIssue {
  path: string;
  message: string;
  line?: number;
}

export type ExternalChangeDisposition = "refresh" | "conflict" | "invalid" | "noop";

export interface ExternalChangeInput {
  hasLocalDirty: boolean;
  changedPaths: string[];
  parseErrors: ExternalParseIssue[];
  previousValid: boolean;
}

export interface ExternalChangeResult {
  disposition: ExternalChangeDisposition;
  changedPaths: string[];
  parseErrors: ExternalParseIssue[];
  message?: string;
}

export function resolveExternalChange(input: ExternalChangeInput): ExternalChangeResult {
  const { hasLocalDirty, changedPaths, parseErrors } = input;
  if (!changedPaths.length) {
    return { disposition: "noop", changedPaths, parseErrors };
  }
  if (parseErrors.length) {
    return {
      disposition: "invalid",
      changedPaths,
      parseErrors,
      message: parseErrors.map((item) => `${item.path}:${item.line ?? "?"} ${item.message}`).join("；")
    };
  }
  if (hasLocalDirty) {
    return {
      disposition: "conflict",
      changedPaths,
      parseErrors,
      message: "本地有未保存修改，外部文件已变化"
    };
  }
  return {
    disposition: "refresh",
    changedPaths,
    parseErrors,
    message: "外部文件已更新，将重新加载"
  };
}

export function fileHashesFromFileSet(
  fileSet: import("../model/entity-types").VaultFileSet,
  pathsOnDisk?: Set<string>
): Record<string, string> {
  const hashes: Record<string, string> = {};
  const all = [fileSet.manifest, ...fileSet.files, ...fileSet.canvasFiles];
  for (const file of all) {
    const path = file.path.toString();
    if (pathsOnDisk && !pathsOnDisk.has(path)) continue;
    hashes[path] = file.version.hash;
  }
  return hashes;
}
