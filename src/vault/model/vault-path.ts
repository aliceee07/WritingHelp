export class VaultPathError extends Error {
  readonly code = "invalid-vault-path" as const;

  constructor(message: string) {
    super(message);
    this.name = "VaultPathError";
  }
}

/** Relative vault path using forward slashes; rejects traversal and absolute paths. */
export class VaultPath {
  readonly segments: readonly string[];

  private constructor(segments: readonly string[]) {
    this.segments = segments;
  }

  static fromString(input: string): VaultPath {
    const raw = String(input ?? "").replace(/\\/g, "/");
    if (/^[a-zA-Z]:\//.test(raw) || /^[a-zA-Z]:$/.test(raw)) {
      throw new VaultPathError("拒绝盘符绝对路径");
    }
    if (raw.startsWith("//")) {
      throw new VaultPathError("拒绝 UNC 路径");
    }
    if (raw.startsWith("/")) {
      throw new VaultPathError("拒绝绝对路径");
    }
    const normalized = raw.replace(/\/+$/, "");
    if (!normalized) {
      throw new VaultPathError("路径不能为空");
    }
    const segments = normalized.split("/");
    for (const segment of segments) {
      if (!segment || segment === "." || segment === "..") {
        throw new VaultPathError(`非法路径片段: ${segment || "(空)"}`);
      }
      if (/[\u0000-\u001F\u007F]/.test(segment)) {
        throw new VaultPathError("路径不能包含控制字符");
      }
    }
    return new VaultPath(segments);
  }

  static tryFromString(input: string): VaultPath | null {
    try {
      return VaultPath.fromString(input);
    } catch {
      return null;
    }
  }

  static join(...parts: string[]): VaultPath {
    const combined = parts
      .map((part) => String(part ?? "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, ""))
      .filter(Boolean)
      .join("/");
    return VaultPath.fromString(combined);
  }

  toString(): string {
    return this.segments.join("/");
  }

  basename(): string {
    return this.segments[this.segments.length - 1] ?? "";
  }

  dirname(): VaultPath | null {
    if (this.segments.length <= 1) return null;
    return new VaultPath(this.segments.slice(0, -1));
  }

  child(name: string): VaultPath {
    const segment = String(name ?? "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (!segment || segment.includes("/")) {
      throw new VaultPathError(`非法子路径名: ${name}`);
    }
    return VaultPath.fromString(`${this.toString()}/${segment}`);
  }

  equals(other: VaultPath): boolean {
    return this.toString() === other.toString();
  }
}

export function slugifyPathSegment(name: string, fallback = "untitled"): string {
  const trimmed = String(name ?? "").trim();
  if (!trimmed) return fallback;
  const slug = trimmed
    .replace(/[<>:"|?*\u0000-\u001F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return slug || fallback;
}
