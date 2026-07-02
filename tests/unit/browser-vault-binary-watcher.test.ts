/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import { BrowserVaultRepository } from "../../src/infrastructure/browser-fs/browser-vault-repository";
import { classifyVaultFileKind } from "../../src/infrastructure/browser-fs/vault-file-inventory";
import {
  createMemoryDirectoryHandle,
  moveMemoryDirectoryFile,
  readMemoryDirectoryBytes,
  readMemoryDirectoryFile,
  setMemoryDirectoryFile,
  writeMemoryDirectoryBytes,
  writeMemoryDirectoryFile
} from "../../src/infrastructure/browser-fs/memory-directory-handle";
import { VaultPath } from "../../src/vault/model/vault-path";
import { parseVaultEntityFile } from "../../src/vault/codec/parse-vault-file";
import { VaultSyncCoordinator } from "../../src/vault/sync/vault-sync-coordinator";
import {
  commitVaultUnitOfWork,
  hashesAfterCommit,
  workspaceFromVaultFileSet
} from "../../src/vault/repository/vault-unit-of-work";
import { buildVaultChangeSet } from "../../src/vault/sync/vault-change-set";
import { buildExportPlan } from "../../src/vault";
import { readPersistedEntityPathIndex } from "../../src/vault/export/vault-entity-index";
import { workspaceFixture } from "./fixtures/vault-round2-fixture";

function bytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

describe("browser vault binary safety and incremental watcher", () => {
  test("binary attachment bytes stay identical after managed markdown save", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("binary-save");
    const repo = new BrowserVaultRepository(handle);
    const attachmentPath = "attachments/hero.png";
    const original = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0x00]);
    await writeMemoryDirectoryBytes(handle, attachmentPath, original);

    const init = await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set([attachmentPath]) });
    expect(init.result.ok).toBe(true);

    const mutated = structuredClone(source);
    mutated.projects[0].storyBlocks[0].notes = "保存后附件应不变";
    const snapshot = await repo.open();
    const save = await commitVaultUnitOfWork(repo, mutated, hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk), snapshot.fileSet, {
      pathsOnDisk: snapshot.pathsOnDisk
    });
    expect(save.result.ok).toBe(true);

    const afterBytes = await readMemoryDirectoryBytes(handle, attachmentPath);
    expect(bytesEqual(afterBytes, original)).toBe(true);
    const opened = await repo.open();
    expect(opened.fileSet.opaqueFiles?.some((file) => file.path.toString() === attachmentPath)).toBe(true);
    expect(opened.fileSet.files.some((file) => file.path.toString() === attachmentPath)).toBe(false);
  });

  test("binary files never call File.text() during open or poll", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("binary-no-text");
    const repo = new BrowserVaultRepository(handle);
    await writeMemoryDirectoryBytes(handle, "attachments/note.pdf", Uint8Array.from([0x25, 0x50, 0x44, 0x46]));
    await writeMemoryDirectoryBytes(handle, "attachments/cover.jpg", Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]));

    await commitVaultUnitOfWork(repo, source, {}, null, {
      pathsOnDisk: new Set(["attachments/note.pdf", "attachments/cover.jpg"])
    });

    repo.testResetTextReadLog();
    await repo.open();
    expect(repo.testGetTextReadPaths()).not.toContain("attachments/note.pdf");
    expect(repo.testGetTextReadPaths()).not.toContain("attachments/cover.jpg");

    repo.testResetTextReadLog();
    await repo.testPollOnce();
    expect(repo.testGetTextReadPaths()).not.toContain("attachments/note.pdf");
    expect(repo.testGetTextReadPaths()).not.toContain("attachments/cover.jpg");
  });

  test("two unchanged polls do not re-read markdown bodies", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("poll-stable");
    const repo = new BrowserVaultRepository(handle);
    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    await repo.open();
    repo.testResetTextReadLog();

    await repo.testPollOnce();
    expect(repo.testGetTextReadPaths()).toEqual([]);

    await repo.testPollOnce();
    expect(repo.testGetTextReadPaths()).toEqual([]);
  });

  test("changing one managed markdown only decodes that file on poll", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("poll-single");
    const repo = new BrowserVaultRepository(handle);
    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    const before = await repo.open();
    const scene = before.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const scenePath = scene.path.toString();

    await repo.testPollOnce();
    repo.testResetTextReadLog();
    await writeMemoryDirectoryFile(handle, scenePath, `${scene.content}\n外部追加\n`);

    await repo.testPollOnce();
    const reads = repo.testGetTextReadPaths();
    expect(reads).toContain(scenePath);
    expect(reads.every((path) => path === scenePath || path.startsWith(".actcanvas/"))).toBe(true);
  });

  test("attachment mutation does not trigger VaultSync conflict", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("attachment-sync");
    const repo = new BrowserVaultRepository(handle);
    const attachmentPath = "attachments/diagram.png";
    await writeMemoryDirectoryBytes(handle, attachmentPath, Uint8Array.from([1, 2, 3, 4]));

    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set([attachmentPath]) });
    const snapshot = await repo.open();

    let conflictState: unknown = null;
    const coordinator = new VaultSyncCoordinator(repo, (state) => {
      conflictState = state.conflict;
    });
    coordinator.start(source, hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk), snapshot.fileSet, snapshot.pathsOnDisk);

    await writeMemoryDirectoryBytes(handle, attachmentPath, Uint8Array.from([9, 8, 7, 6]));
    await repo.testPollOnce();

    expect(conflictState).toBeNull();
    coordinator.stop();
  });

  test("managed markdown external rename still emits rename with entityId", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("rename-entity");
    const repo = new BrowserVaultRepository(handle);
    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    const before = await repo.open();
    const scene = before.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const entityId = parseVaultEntityFile(scene.content, scene.path.toString()).value?.id;
    const archivePath = `归档/${scene.path.basename()}`;

    await moveMemoryDirectoryFile(handle, scene.path.toString(), archivePath);
    const events = await repo.testPollOnce();
    const rename = events.find((event) => event.type === "rename");
    expect(rename).toMatchObject({ type: "rename", from: scene.path.toString(), to: archivePath, entityId });
  });

  test("ownership index, journal, and empty directory init still work", async () => {
    const handle = createMemoryDirectoryHandle("regression");
    const emptyRepo = new BrowserVaultRepository(handle);
    const emptySnapshot = await emptyRepo.open();
    expect(emptySnapshot.pathsOnDisk?.size ?? 0).toBe(0);
    const source = workspaceFixture();
    const plan = buildExportPlan(source, { previousSnapshot: emptySnapshot.fileSet });
    const changes = buildVaultChangeSet(plan, emptySnapshot.fileSet, {}, emptySnapshot.pathsOnDisk);
    expect(changes.find((change) => change.path.toString() === "ActCanvas.md")?.op).toBe("create");

    const init = await commitVaultUnitOfWork(emptyRepo, source, {}, emptySnapshot.fileSet, {
      pathsOnDisk: emptySnapshot.pathsOnDisk
    });
    expect(init.result.ok).toBe(true);
    const opened = await emptyRepo.open();
    expect(Object.keys(opened.fileSet.entityPathIndex ?? {}).length).toBeGreaterThan(0);
    const persisted = await readPersistedEntityPathIndex(emptyRepo);
    expect(persisted).toEqual(opened.fileSet.entityPathIndex);

    const parsed = workspaceFromVaultFileSet(opened.fileSet);
    expect(parsed.errors).toEqual([]);
    expect(parsed.document).not.toBeNull();
  });
});

describe("browser vault MIME classification and fresh read", () => {
  test("classifyVaultFileKind prioritizes text extensions over empty or octet-stream MIME", () => {
    expect(classifyVaultFileKind("项目/a.md", "")).toBe("text-candidate");
    expect(classifyVaultFileKind("项目/a.md", "application/octet-stream")).toBe("text-candidate");
    expect(classifyVaultFileKind(".actcanvas/entity-path-index.json", "")).toBe("text-candidate");
    expect(classifyVaultFileKind("attachments/raw", "")).toBe("opaque");
    expect(classifyVaultFileKind(".obsidian/workspace.json", "")).toBe("opaque");
  });

  test("markdown and actcanvas json with browser-like MIME are readable", async () => {
    const handle = createMemoryDirectoryHandle("mime-read");
    const repo = new BrowserVaultRepository(handle);
    await setMemoryDirectoryFile(handle, "项目/笔记.md", "# 笔记\n", { mediaType: "" });
    await setMemoryDirectoryFile(handle, "项目/八进制.md", "# octet\n", { mediaType: "application/octet-stream" });
    await setMemoryDirectoryFile(handle, ".actcanvas/entity-path-index.json", '{"scene-1":"项目/x.md"}\n', {
      mediaType: ""
    });

    repo.testResetTextReadLog();
    expect((await repo.read(VaultPath.fromString("项目/笔记.md"))).file?.content).toBe("# 笔记\n");
    expect((await repo.read(VaultPath.fromString("项目/八进制.md"))).file?.content).toBe("# octet\n");
    expect((await repo.read(VaultPath.fromString(".actcanvas/entity-path-index.json"))).file?.content).toContain(
      "scene-1"
    );
  });

  test("extensionless empty-MIME file never calls text on open", async () => {
    const handle = createMemoryDirectoryHandle("no-ext");
    const repo = new BrowserVaultRepository(handle);
    await setMemoryDirectoryFile(handle, "attachments/raw", new Uint8Array([0x00, 0x01, 0x02]), { mediaType: "" });

    repo.testResetTextReadLog();
    await repo.open();
    expect(repo.testGetTextReadPaths()).not.toContain("attachments/raw");
  });

  test("commit with stale expectedHash rejects same-length external overwrite via fresh read", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("fresh-hash");
    const repo = new BrowserVaultRepository(handle);
    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    const snapshot = await repo.open();
    const scene = snapshot.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const scenePath = scene.path.toString();
    const staleHash = hashesAfterCommit(snapshot.fileSet, snapshot.pathsOnDisk)[scenePath];

    const { parent, fileName } = await (async () => {
      const segments = scenePath.split("/");
      const name = segments.pop()!;
      let current = handle;
      for (const segment of segments) {
        current = await current.getDirectoryHandle(segment);
      }
      return { parent: current, fileName: name };
    })();
    const diskMeta = await (await parent.getFileHandle(fileName)).getFile();
    const external = scene.content.includes("开场") ? scene.content.replace("开场", "开幕") : `${scene.content}X`.slice(0, scene.content.length);
    expect(new TextEncoder().encode(external).length).toBe(new TextEncoder().encode(scene.content).length);

    await setMemoryDirectoryFile(handle, scenePath, external, {
      mediaType: "",
      lastModified: diskMeta.lastModified
    });

    const result = await repo.commit([
      {
        op: "update",
        path: VaultPath.fromString(scenePath),
        content: `${scene.content}\n本地写入\n`,
        expectedHash: staleHash
      }
    ]);
    expect(result.ok).toBe(false);
    expect(result.conflicts.some((item) => item.reason.includes("hash"))).toBe(true);
    expect(await readMemoryDirectoryFile(handle, scenePath)).toBe(external);
  });

  test("fresh read updates text cache used by subsequent open", async () => {
    const source = workspaceFixture();
    const handle = createMemoryDirectoryHandle("fresh-cache");
    const repo = new BrowserVaultRepository(handle);
    await commitVaultUnitOfWork(repo, source, {}, null, { pathsOnDisk: new Set() });
    const snapshot = await repo.open();
    const scene = snapshot.fileSet.files.find((file) => {
      const parsed = parseVaultEntityFile(file.content, file.path.toString());
      return parsed.ok && parsed.value?.type === "scene";
    })!;
    const scenePath = scene.path.toString();
    const external = scene.content.includes("开场") ? scene.content.replace("开场", "开幕") : `${scene.content}Y`.slice(0, scene.content.length);

    await setMemoryDirectoryFile(handle, scenePath, external, { mediaType: "" });
    await repo.read(VaultPath.fromString(scenePath));

    const reopened = await repo.open();
    const sceneAfter = reopened.fileSet.files.find((file) => file.path.toString() === scenePath)!;
    expect(sceneAfter.content).toBe(external);
  });
});
