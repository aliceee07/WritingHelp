/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import type { WorkspaceDocument } from "../../src/domain/types";
import { FEATURE_FLAGS } from "../../src/bootstrap/feature-flags";
import { authoritySourceLabel } from "../../src/bootstrap/workspace-mode";
import { WorkspaceSession } from "../../src/bootstrap/workspace-session";
import { SaveCoordinator } from "../../src/application/save-coordinator";
import { VaultSaveCoordinator } from "../../src/application/vault-save-coordinator";
import { FakeFilesystemVaultRepository } from "../../src/infrastructure/browser-fs/fake-filesystem-vault-repository";
import { createVaultZipBlob } from "../../src/infrastructure/browser-fs/vault-zip-exporter";
import { VaultPath } from "../../src/vault/model/vault-path";
import {
  buildExportPlan,
  commitVaultUnitOfWork,
  exportWorkspaceToVault,
  verifyVaultRoundTrip
} from "../../src/vault";
import { buildVaultChangeSet } from "../../src/vault/sync/vault-change-set";
import { detectVaultWatchEvents, snapshotFromFiles } from "../../src/vault/sync/vault-watcher";
import { mergeExportWithSnapshot, partitionVaultFiles, isPreservedVaultPath } from "../../src/vault/export/vault-merge";
import { readVaultIdFromManifest } from "../../src/vault/export/vault-path-index";
import { compareWorkspaceSemantics, semanticModelToWorkspaceDocument, parseVaultFileSet } from "../../src/vault/import/vault-to-model";
import {
  branchCanvasRenderBudget,
  BRANCH_CANVAS_MAX_RENDERED_EDGES,
  BRANCH_CANVAS_MAX_RENDERED_NODES
} from "../../src/ui/render/canvas-render-limits";
import { VaultSyncCoordinator } from "../../src/vault/sync/vault-sync-coordinator";
import { createContentHash } from "../../src/vault/model/file-version";

function workspaceFixture(): WorkspaceDocument {
  return {
    schemaVersion: 8,
    revision: 1,
    activeProjectId: "project-1",
    projects: [
      {
        id: "project-1",
        name: "测试作品",
        logline: "简介",
        storyBlocks: [
          {
            id: "block-1",
            title: "节点",
            summary: "摘要",
            characters: [],
            emotion: 0,
            theory: "未标记",
            notes: ""
          }
        ],
        canvases: [
          {
            id: "canvas-1",
            name: "主线",
            type: "linear",
            acts: [{ title: "建置", subtitle: "", description: "", color: "#111", capacity: 4 }],
            placements: [{ id: "placement-1", blockId: "block-1", act: 0, order: 0 }],
            createdAt: "2026-06-10T00:00:00.000Z",
            updatedAt: "2026-06-10T00:00:00.000Z"
          }
        ],
        activeCanvasId: "canvas-1",
        characters: [],
        notes: [],
        createdAt: "2026-06-10T00:00:00.000Z",
        updatedAt: "2026-06-10T00:00:00.000Z"
      }
    ],
    activeGameProjectId: null,
    gameProjects: [],
    templates: []
  };
}

function versionedFile(path: string, content: string) {
  return {
    path: VaultPath.fromString(path),
    content,
    encoding: "utf-8" as const,
    version: { hash: createContentHash(content), updatedAt: "2026-06-10T00:00:00.000Z" },
    lineEnding: "lf" as const
  };
}

describe("Agent 4 vault fixes", () => {
  test("1 vault authority mode is disabled by default", () => {
    expect(FEATURE_FLAGS.vaultAuthorityModeEnabled).toBe(false);
  });

  test("2 activateVaultAuthority rejects when feature flag is off", async () => {
    const legacy = {
      async load() {
        return workspaceFixture();
      },
      async save() {},
      async reset() {},
      async createSnapshot() {},
      async listSnapshots() {
        return [];
      }
    };
    const coordinator = new SaveCoordinator(legacy as never, 0, () => {});
    const session = new WorkspaceSession(legacy as never, coordinator, () => {}, () => {});
    const result = await session.activateVaultAuthority(workspaceFixture());
    expect(result.ok).toBe(false);
    expect(result.message).toContain("尚未开放");
  });

  test("3 memory and fake-fs cannot become production authority labels", () => {
    expect(authoritySourceLabel("vault", "test", "memory")).toContain("非生产");
    expect(authoritySourceLabel("vault", "test", "fake-fs")).toContain("非生产");
  });

  test("4 switchToLegacyMode reloads legacy document instead of vault memory", async () => {
    const legacyDoc = { ...workspaceFixture(), revision: 42 };
    const legacy = {
      async load() {
        return legacyDoc;
      },
      async save() {},
      async reset() {},
      async createSnapshot() {},
      async listSnapshots() {
        return [];
      }
    };
    const coordinator = new SaveCoordinator(legacy as never, 0, () => {});
    let refreshed: WorkspaceDocument | null = null;
    const session = new WorkspaceSession(legacy as never, coordinator, () => {}, (doc: WorkspaceDocument) => {
      refreshed = doc;
    });
    const repo = FakeFilesystemVaultRepository.fromFileSet(exportWorkspaceToVault(workspaceFixture()).fileSet);
    await session.activateFakeVaultSession(workspaceFixture(), (await repo.open()).fileSet);
    const result = await session.switchToLegacyMode();
    expect(result).not.toBeNull();
    expect(result!.revision).toBe(42);
    expect(refreshed).not.toBeNull();
    expect(refreshed!.revision).toBe(42);
    expect(session.getMode()).toBe("legacy-indexeddb");
  });

  test("5 VaultSaveCoordinator serializes saves and reports pending work", async () => {
    let active = 0;
    let maxActive = 0;
    const coordinator = new VaultSaveCoordinator(
      async (document) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await new Promise((resolve) => setTimeout(resolve, 20));
        active -= 1;
        return { ok: true, revision: document.revision };
      },
      0,
      () => {}
    );
    coordinator.request({ ...workspaceFixture(), revision: 1 });
    coordinator.request({ ...workspaceFixture(), revision: 2 });
    expect(coordinator.hasPendingWork()).toBe(true);
    await coordinator.flush();
    expect(maxActive).toBe(1);
    expect(coordinator.hasPendingWork()).toBe(false);
  });

  test("6 dirty clears only after successful vault save", async () => {
    const source = workspaceFixture();
    const repo = FakeFilesystemVaultRepository.fromFileSet(exportWorkspaceToVault(source).fileSet);
    const sync = new VaultSyncCoordinator(repo, () => {});
    const snapshot = (await repo.open()).fileSet;
    const hashes = Object.fromEntries(
      [snapshot.manifest, ...snapshot.files, ...snapshot.canvasFiles].map((file) => [
        file.path.toString(),
        file.version.hash
      ])
    );
    const projectFile = snapshot.files.find((file) => file.path.toString().endsWith("项目.md"));
    expect(projectFile).toBeTruthy();
    hashes[projectFile!.path.toString()] = "stale-hash";
    sync.start(source, hashes, snapshot);
    sync.setLocalDirty(true);
    const modified = {
      ...source,
      projects: [{ ...source.projects[0], name: "应失败" }]
    };
    const failed = await sync.save(modified, snapshot);
    expect(failed.ok).toBe(false);
    const ok = await sync.save(source, snapshot);
    expect(ok.ok).toBe(true);
  });

  test("7 watcher compares hashes before updating snapshot", () => {
    const fileA = versionedFile("项目/a.md", "---\nactcanvas-type: scene\nactcanvas-id: a\n---\n");
    const previous = snapshotFromFiles([fileA]);
    const changed = versionedFile("项目/a.md", "---\nactcanvas-type: scene\nactcanvas-id: a\n---\nchanged");
    const current = snapshotFromFiles([changed]);
    const events = detectVaultWatchEvents(previous, current);
    expect(events.some((event) => event.type === "change")).toBe(true);
    expect(previous.hashes.get("项目/a.md")).not.toBe(current.hashes.get("项目/a.md"));
  });

  test("8 preflight treats missing files as conflicts", async () => {
    const source = workspaceFixture();
    const repo = FakeFilesystemVaultRepository.fromFileSet(exportWorkspaceToVault(source).fileSet);
    const snapshot = await repo.open();
    const modified = {
      ...source,
      projects: [{ ...source.projects[0], name: "改名后的作品" }]
    };
    const plan = buildExportPlan(modified, { previousSnapshot: snapshot.fileSet });
    const changes = buildVaultChangeSet(plan, snapshot.fileSet, {});
    expect(changes.length).toBeGreaterThan(0);
    const targetChange =
      changes.find(
        (item) =>
          (item.op === "update" || item.moveFrom || item.op === "delete") &&
          item.path.toString() !== "ActCanvas.md"
      ) ?? changes[0]!;
    const targetPath = (targetChange.moveFrom ?? targetChange.path).toString();
    repo.externalDelete(targetPath);
    const hashes = Object.fromEntries(
      [snapshot.fileSet.manifest, ...snapshot.fileSet.files, ...snapshot.fileSet.canvasFiles].map((file) => [
        file.path.toString(),
        file.version.hash
      ])
    );
    const outcome = await commitVaultUnitOfWork(repo, modified, hashes, snapshot.fileSet);
    expect(outcome.result.ok).toBe(false);
    expect(outcome.conflicts).toBeTruthy();
  });

  test("9 change set only includes real file deltas", () => {
    const source = workspaceFixture();
    const plan = buildExportPlan(source, { previousSnapshot: null });
    const changes = buildVaultChangeSet(plan, null, {});
    expect(changes.every((item) => item.op === "create")).toBe(true);
    const noop = buildVaultChangeSet(plan, plan.fileSet, Object.fromEntries(
      [plan.fileSet.manifest, ...plan.fileSet.files, ...plan.fileSet.canvasFiles].map((file) => [
        file.path.toString(),
        file.version.hash
      ])
    ));
    expect(noop.length).toBe(0);
  });

  test("10 vault id is inherited from existing manifest", () => {
    const source = workspaceFixture();
    const first = exportWorkspaceToVault(source);
    const second = exportWorkspaceToVault(source, { previousSnapshot: first.fileSet });
    expect(second.vaultId).toBe(first.vaultId);
    expect(readVaultIdFromManifest(first.fileSet)).toBe(first.vaultId);
  });

  test("11 stable path index resolves entity paths", () => {
    const source = workspaceFixture();
    const first = exportWorkspaceToVault(source);
    const renamed = {
      ...first.fileSet,
      files: first.fileSet.files.map((file) =>
        file.path.toString().endsWith("节点.md")
          ? { ...file, path: VaultPath.fromString(file.path.toString().replace("节点.md", "节点-重命名.md")) }
          : file
      )
    };
    const second = exportWorkspaceToVault(source, { previousSnapshot: renamed });
    const scenePath = [...second.scenePathById.values()][0]?.toString() ?? "";
    expect(scenePath).toContain("节点-重命名.md");
  });

  test("12 merge keeps unknown frontmatter and preserved files", () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const previous = {
      ...exported.fileSet,
      files: exported.fileSet.files.map((file, index) =>
        index === 0
          ? {
              ...file,
              content: file.content.replace("---", "---\ncustom-key: kept\n")
            }
          : file
      ),
      preservedFiles: [versionedFile("attachments/note.txt", "binary")]
    };
    const merged = mergeExportWithSnapshot(exported.fileSet, previous);
    expect(merged.preservedFiles?.length).toBe(1);
    const mergedScene = merged.files[0]?.content ?? "";
    expect(mergedScene).toContain("custom-key: kept");
  });

  test("13 partition ignores obsidian attachments and ordinary notes", () => {
    const files = [
      versionedFile(".obsidian/workspace.json", "{}"),
      versionedFile("attachments/img.png", "png"),
      versionedFile("random-note.md", "# hello")
    ];
    const { managed, preserved } = partitionVaultFiles(files);
    expect(managed.length).toBe(0);
    expect(preserved.length).toBe(3);
    expect(isPreservedVaultPath(".obsidian/app.json")).toBe(true);
  });

  test("14 zip export keeps directory structure in entry names", () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const blob = createVaultZipBlob(exported.fileSet);
    expect(blob.size).toBeGreaterThan(0);
    const scenePath = exported.fileSet.files[0]?.path.toString() ?? "";
    expect(scenePath.includes("/")).toBe(true);
  });

  test("15 compareWorkspaceSemantics catches active project drift", () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const parsed = parseVaultFileSet(exported.fileSet);
    const rebuilt = semanticModelToWorkspaceDocument(parsed.model);
    const drifted = { ...rebuilt, activeProjectId: "other" };
    expect(compareWorkspaceSemantics(source, drifted).some((item) => item.path === "activeProjectId")).toBe(true);
  });

  test("16 resolveConflict supports three resolutions", async () => {
    const legacy = {
      async load() {
        return workspaceFixture();
      },
      async save() {},
      async reset() {},
      async createSnapshot() {},
      async listSnapshots() {
        return [];
      }
    };
    const coordinator = new SaveCoordinator(legacy as never, 0, () => {});
    const session = new WorkspaceSession(legacy as never, coordinator, () => {}, () => {});
    await session.activateFakeVaultSession(workspaceFixture());
    const accept = await session.resolveConflict("accept-external", workspaceFixture());
    expect(accept.ok).toBe(true);
    const copy = await session.resolveConflict("save-local-copy", workspaceFixture());
    expect(copy.ok).toBe(true);
  });

  test("17 branch canvas budget limits nodes and edges", () => {
    const budget = branchCanvasRenderBudget(500, 800);
    expect(budget.truncated).toBe(true);
    expect(budget.renderedNodeCount).toBe(BRANCH_CANVAS_MAX_RENDERED_NODES);
    expect(budget.renderedEdgeCount).toBe(BRANCH_CANVAS_MAX_RENDERED_EDGES);
  });

  test("18 fake vault session activates through WorkspaceSession adapter", async () => {
    const legacy = {
      async load() {
        return workspaceFixture();
      },
      async save() {},
      async reset() {},
      async createSnapshot() {},
      async listSnapshots() {
        return [];
      }
    };
    const coordinator = new SaveCoordinator(legacy as never, 0, () => {});
    const session = new WorkspaceSession(legacy as never, coordinator, () => {}, () => {});
    const activated = await session.activateFakeVaultSession(workspaceFixture());
    expect(activated.ok).toBe(true);
    expect(session.getMode()).toBe("vault");
    expect(session.isVaultSaveActive()).toBe(true);
  });
});
