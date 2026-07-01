/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import type { WorkspaceDocument } from "../../src/domain/types";
import {
  commitVaultUnitOfWork,
  exportWorkspaceToVault,
  InMemoryVaultRepository,
  parseVaultFileSet,
  resolveExternalChange,
  semanticModelToWorkspaceDocument,
  verifyVaultRoundTrip,
  VaultSyncCoordinator
} from "../../src/vault";
import { branchCanvasRenderBudget, BRANCH_CANVAS_MAX_RENDERED_NODES } from "../../src/ui/render/canvas-render-limits";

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

describe("vault integration", () => {
  test("legacy export round-trip semantics stay consistent after re-read", async () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const repo = InMemoryVaultRepository.fromFileSet(exported.fileSet);
    const snapshot = await repo.open();
    expect(verifyVaultRoundTrip(source, snapshot.fileSet)).toEqual([]);
  });

  test("commit rejects expected hash mismatch without overwriting", async () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const repo = InMemoryVaultRepository.fromFileSet(exported.fileSet);
    const snapshot = await repo.open();
    const manifestPath = snapshot.fileSet.manifest.path.toString();
    const staleHash = "deadbeef";
    const result = await repo.commit([
      {
        path: snapshot.fileSet.manifest.path,
        content: "tampered",
        expectedHash: staleHash
      }
    ]);
    expect(result.ok).toBe(false);
    expect(result.conflicts[0]?.path).toBe(manifestPath);
    const reread = await repo.read(snapshot.fileSet.manifest.path);
    expect(reread.file?.content).not.toBe("tampered");
  });

  test("unit of work commit updates hashes on success", async () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source, "vault-fixed-id");
    const repo = InMemoryVaultRepository.fromFileSet(exported.fileSet);
    const snapshot = await repo.open();
    const hashes = Object.fromEntries(
      [snapshot.fileSet.manifest, ...snapshot.fileSet.files, ...snapshot.fileSet.canvasFiles].map((file) => [
        file.path.toString(),
        file.version.hash
      ])
    );
    const outcome = await commitVaultUnitOfWork(repo, source, hashes, snapshot.fileSet);
    expect(outcome.result.ok).toBe(true);
  });

  test("external legal change refreshes when not dirty", () => {
    const resolution = resolveExternalChange({
      hasLocalDirty: false,
      changedPaths: ["项目/a.md"],
      parseErrors: [],
      previousValid: true
    });
    expect(resolution.disposition).toBe("refresh");
  });

  test("external illegal markdown keeps last valid state disposition", () => {
    const resolution = resolveExternalChange({
      hasLocalDirty: false,
      changedPaths: ["项目/bad.md"],
      parseErrors: [{ path: "项目/bad.md", message: "缺少 type", line: 3 }],
      previousValid: true
    });
    expect(resolution.disposition).toBe("invalid");
    expect(resolution.message).toContain("项目/bad.md");
  });

  test("local dirty plus external change surfaces conflict", () => {
    const resolution = resolveExternalChange({
      hasLocalDirty: true,
      changedPaths: ["项目/a.md"],
      parseErrors: [],
      previousValid: true
    });
    expect(resolution.disposition).toBe("conflict");
  });

  test("file rename preserves entity via sync coordinator refresh", async () => {
    const source = workspaceFixture();
    const exported = exportWorkspaceToVault(source);
    const repo = InMemoryVaultRepository.fromFileSet(exported.fileSet);
    let refreshed: WorkspaceDocument | null = null;
    const coordinator = new VaultSyncCoordinator(repo, (_state, document) => {
      refreshed = document;
    });
    coordinator.start(source, {}, exported.fileSet);
    const sceneFile = exported.fileSet.files[0];
    const oldPath = sceneFile.path.toString();
    const newPath = oldPath.replace(/[^/]+\.md$/, "renamed-scene.md");
    repo.simulateRename(oldPath, newPath, "block-1");
    await new Promise((resolve) => setTimeout(resolve, 0));
    const parsed = parseVaultFileSet((await repo.open()).fileSet);
    const modelDoc = semanticModelToWorkspaceDocument(parsed.model);
    expect(modelDoc.projects[0]?.storyBlocks[0]?.id).toBe("block-1");
    coordinator.stop();
    expect(refreshed).toBeTruthy();
  });

  test("branch canvas render budget caps node dom generation", () => {
    const budget = branchCanvasRenderBudget(500, 900);
    expect(budget.truncated).toBe(true);
    expect(budget.renderedNodeCount).toBe(BRANCH_CANVAS_MAX_RENDERED_NODES);
  });
});
