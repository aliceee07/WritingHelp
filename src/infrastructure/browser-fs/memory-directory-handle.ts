type DirNode = { kind: "dir"; children: Map<string, DirNode | FileNode> };
type FileNode = { kind: "file"; content: string | Uint8Array; mediaType?: string; lastModified: number };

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
    if (!node || isDir(node)) {
      throw new Error("not a file");
    }
    const fileNode = node as FileNode;
    const lastModified = fileNode.lastModified;
    if (fileNode.content instanceof Uint8Array) {
      const copy = new Uint8Array(fileNode.content);
      return new File([copy], this.fileName, {
        type: fileNode.mediaType ?? "application/octet-stream",
        lastModified
      });
    }
    return new File([fileNode.content], this.fileName, { type: fileNode.mediaType ?? "", lastModified });
  }

  async createWritable(): Promise<FileSystemWritableFileStream> {
    const parent = this.parent;
    const fileName = this.fileName;
    let content: string | Uint8Array = "";
    const existing = parent.children.get(fileName);
    if (existing && !isDir(existing)) {
      content = existing.content instanceof Uint8Array ? new Uint8Array(existing.content) : existing.content;
    }
    let mediaType = (existing && !isDir(existing) ? (existing as FileNode).mediaType : undefined) ?? "";
    return {
      write(data: string | BufferSource | Blob) {
        if (typeof data === "string") {
          content = data;
          if (mediaType === undefined || mediaType === "") mediaType = "";
        } else if (data instanceof Uint8Array) {
          content = new Uint8Array(data);
          mediaType = "application/octet-stream";
        } else if (data instanceof ArrayBuffer) {
          content = new Uint8Array(data);
          mediaType = "application/octet-stream";
        } else if (ArrayBuffer.isView(data)) {
          content = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
          mediaType = "application/octet-stream";
        } else if (data instanceof Blob) {
          content = "";
          mediaType = data.type || "application/octet-stream";
        } else {
          content = new TextDecoder().decode(data);
          mediaType = "text/plain";
        }
        return Promise.resolve();
      },
      close() {
        const node: FileNode =
          content instanceof Uint8Array
            ? { kind: "file", content, mediaType, lastModified: Date.now() }
            : { kind: "file", content, mediaType, lastModified: Date.now() };
        parent.children.set(fileName, node);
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
  readonly node: DirNode;
  private permissionState: PermissionState;

  constructor(name: string, node?: DirNode, permissionState: PermissionState = "granted") {
    this.name = name;
    this.node = node ?? { kind: "dir", children: new Map() };
    this.permissionState = permissionState;
  }

  setPermissionState(state: PermissionState): void {
    this.permissionState = state;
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
    this.node.children.set(name, { kind: "file", content: "", mediaType: "", lastModified: Date.now() });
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
    return this.permissionState;
  }

  async requestPermission(): Promise<PermissionState> {
    if (this.permissionState === "prompt") {
      this.permissionState = "granted";
    }
    return this.permissionState;
  }

  resolve(_possibleDescendant: FileSystemHandle): Promise<string[] | null> {
    return Promise.resolve(null);
  }
}

/** In-memory File System Access API handle for BrowserVaultRepository tests. */
export function createMemoryDirectoryHandle(
  name = "vault",
  permissionState: PermissionState = "granted"
): FileSystemDirectoryHandle {
  return new MemoryDirectoryHandle(name, undefined, permissionState);
}

export function setMemoryDirectoryPermissionState(
  handle: FileSystemDirectoryHandle,
  state: PermissionState
): void {
  (handle as MemoryDirectoryHandle).setPermissionState(state);
}

export interface MemoryDirectoryFileOptions {
  mediaType?: string;
  lastModified?: number;
}

function getMemoryRootNode(root: FileSystemDirectoryHandle): DirNode {
  return (root as MemoryDirectoryHandle).node;
}

async function resolveMemoryParentNode(
  root: FileSystemDirectoryHandle,
  filePath: string,
  create: boolean
): Promise<{ parent: DirNode; fileName: string }> {
  const segments = filePath.split("/").filter(Boolean);
  const fileName = segments.pop();
  if (!fileName) throw new Error(`invalid file path: ${filePath}`);
  let current = getMemoryRootNode(root);
  for (const segment of segments) {
    const child = current.children.get(segment);
    if (!child) {
      if (!create) throw new DOMException("NotFoundError");
      const created: DirNode = { kind: "dir", children: new Map() };
      current.children.set(segment, created);
      current = created;
      continue;
    }
    if (!isDir(child)) throw new DOMException("InvalidStateError");
    current = child;
  }
  return { parent: current, fileName };
}

/** Directly set a memory file node (precise mediaType / lastModified for tests). */
export async function setMemoryDirectoryFile(
  root: FileSystemDirectoryHandle,
  filePath: string,
  content: string | Uint8Array,
  options: MemoryDirectoryFileOptions = {}
): Promise<void> {
  const { parent, fileName } = await resolveMemoryParentNode(root, filePath, true);
  const existing = parent.children.get(fileName);
  const lastModified = options.lastModified ?? (existing && !isDir(existing) ? existing.lastModified : Date.now());
  const mediaType =
    options.mediaType ??
    (existing && !isDir(existing) ? existing.mediaType : content instanceof Uint8Array ? "application/octet-stream" : "");
  parent.children.set(fileName, { kind: "file", content, mediaType, lastModified });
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

export async function readMemoryDirectoryBytes(
  root: FileSystemDirectoryHandle,
  filePath: string
): Promise<Uint8Array> {
  const { parent, fileName } = await resolveParentDirectory(root, filePath, false);
  const handle = await parent.getFileHandle(fileName);
  const buffer = await (await handle.getFile()).arrayBuffer();
  return new Uint8Array(buffer);
}

export async function writeMemoryDirectoryBytes(
  root: FileSystemDirectoryHandle,
  filePath: string,
  bytes: Uint8Array,
  options: MemoryDirectoryFileOptions = {}
): Promise<void> {
  await setMemoryDirectoryFile(root, filePath, bytes, options);
}

export async function writeMemoryDirectoryFile(
  root: FileSystemDirectoryHandle,
  filePath: string,
  content: string,
  options: MemoryDirectoryFileOptions = {}
): Promise<void> {
  if (options.mediaType !== undefined || options.lastModified !== undefined) {
    await setMemoryDirectoryFile(root, filePath, content, options);
    return;
  }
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
