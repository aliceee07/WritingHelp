type DirNode = { kind: "dir"; children: Map<string, DirNode | FileNode> };
type FileNode = { kind: "file"; content: string };

function isDir(node: DirNode | FileNode): node is DirNode {
  return node.kind === "dir";
}

function getDir(root: DirNode, segments: string[], create = false): DirNode | null {
  let current = root;
  for (const segment of segments) {
    const child = current.children.get(segment);
    if (!child) {
      if (!create) return null;
      const next: DirNode = { kind: "dir", children: new Map() };
      current.children.set(segment, next);
      current = next;
      continue;
    }
    if (!isDir(child)) return null;
    current = child;
  }
  return current;
}

class MemoryFileHandle implements FileSystemFileHandle {
  readonly kind = "file" as const;
  readonly name: string;

  constructor(
    private readonly parent: DirNode,
    private readonly fileName: string
  ) {
    this.name = fileName;
  }

  async getFile(): Promise<File> {
    const node = this.parent.children.get(this.fileName);
    if (!node || !isDir(node)) {
      const content = (node as FileNode)?.content ?? "";
      return new File([content], this.fileName, { type: "text/plain" });
    }
    throw new Error("not a file");
  }

  async createWritable(): Promise<FileSystemWritableFileStream> {
    const parent = this.parent;
    const fileName = this.fileName;
    let content = "";
    const existing = parent.children.get(fileName);
    if (existing && !isDir(existing)) content = existing.content;
    return {
      write(data: string | BufferSource | Blob) {
        if (typeof data === "string") content = data;
        else if (data instanceof Blob) content = "";
        else content = new TextDecoder().decode(data);
        return Promise.resolve();
      },
      close() {
        parent.children.set(fileName, { kind: "file", content });
        return Promise.resolve();
      },
      abort() {
        return Promise.resolve();
      }
    } as FileSystemWritableFileStream;
  }

  async isSameEntry(other: FileSystemHandle): Promise<boolean> {
    return other === this;
  }

  async queryPermission(): Promise<PermissionState> {
    return "granted";
  }

  async requestPermission(): Promise<PermissionState> {
    return "granted";
  }

  resolve(possibleDescendant: FileSystemHandle): Promise<string[] | null> {
    return Promise.resolve(null);
  }
}

class MemoryDirectoryHandle implements FileSystemDirectoryHandle {
  readonly kind = "directory" as const;
  readonly name: string;
  private readonly node: DirNode;

  constructor(name: string, node?: DirNode) {
    this.name = name;
    this.node = node ?? { kind: "dir", children: new Map() };
  }

  async getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<FileSystemDirectoryHandle> {
    const existing = this.node.children.get(name);
    if (existing) {
      if (!isDir(existing)) throw new DOMException("InvalidStateError");
      return new MemoryDirectoryHandle(name, existing);
    }
    if (!options?.create) throw new DOMException("NotFoundError");
    const created: DirNode = { kind: "dir", children: new Map() };
    this.node.children.set(name, created);
    return new MemoryDirectoryHandle(name, created);
  }

  async getFileHandle(name: string, options?: { create?: boolean }): Promise<FileSystemFileHandle> {
    const existing = this.node.children.get(name);
    if (existing) {
      if (isDir(existing)) throw new DOMException("InvalidStateError");
      return new MemoryFileHandle(this.node, name);
    }
    if (!options?.create) throw new DOMException("NotFoundError");
    this.node.children.set(name, { kind: "file", content: "" });
    return new MemoryFileHandle(this.node, name);
  }

  async removeEntry(name: string): Promise<void> {
    if (!this.node.children.delete(name)) throw new DOMException("NotFoundError");
  }

  async *values(): AsyncIterableIterator<FileSystemHandle> {
    for (const [childName, child] of this.node.children) {
      if (isDir(child)) yield new MemoryDirectoryHandle(childName, child);
      else yield new MemoryFileHandle(this.node, childName);
    }
  }

  async *entries(): AsyncIterableIterator<[string, FileSystemHandle]> {
    for (const [childName, child] of this.node.children) {
      if (isDir(child)) yield [childName, new MemoryDirectoryHandle(childName, child)];
      else yield [childName, new MemoryFileHandle(this.node, childName)];
    }
  }

  async *keys(): AsyncIterableIterator<string> {
    for (const childName of this.node.children.keys()) yield childName;
  }

  async isSameEntry(other: FileSystemHandle): Promise<boolean> {
    return other === this;
  }

  async queryPermission(): Promise<PermissionState> {
    return "granted";
  }

  async requestPermission(): Promise<PermissionState> {
    return "granted";
  }

  resolve(_possibleDescendant: FileSystemHandle): Promise<string[] | null> {
    return Promise.resolve(null);
  }
}

/** In-memory File System Access API handle for BrowserVaultRepository tests. */
export function createMemoryDirectoryHandle(name = "vault"): FileSystemDirectoryHandle {
  return new MemoryDirectoryHandle(name);
}

async function resolveParentDirectory(
  root: FileSystemDirectoryHandle,
  filePath: string,
  create: boolean
): Promise<{ parent: FileSystemDirectoryHandle; fileName: string }> {
  const segments = filePath.split("/").filter(Boolean);
  const fileName = segments.pop();
  if (!fileName) throw new Error(`invalid file path: ${filePath}`);
  let current = root;
  for (const segment of segments) {
    current = await current.getDirectoryHandle(segment, create ? { create: true } : undefined);
  }
  return { parent: current, fileName };
}

export async function readMemoryDirectoryFile(
  root: FileSystemDirectoryHandle,
  filePath: string
): Promise<string> {
  const { parent, fileName } = await resolveParentDirectory(root, filePath, false);
  const handle = await parent.getFileHandle(fileName);
  return (await handle.getFile()).text();
}

export async function writeMemoryDirectoryFile(
  root: FileSystemDirectoryHandle,
  filePath: string,
  content: string
): Promise<void> {
  const { parent, fileName } = await resolveParentDirectory(root, filePath, true);
  const handle = await parent.getFileHandle(fileName, { create: true });
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
}

/** Move a vault file on disk without touching `.actcanvas` sidecars. */
export async function moveMemoryDirectoryFile(
  root: FileSystemDirectoryHandle,
  fromPath: string,
  toPath: string
): Promise<void> {
  const content = await readMemoryDirectoryFile(root, fromPath);
  await writeMemoryDirectoryFile(root, toPath, content);
  const { parent, fileName } = await resolveParentDirectory(root, fromPath, false);
  await parent.removeEntry(fileName);
}
