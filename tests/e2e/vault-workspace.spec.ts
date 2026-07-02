import { expect, test, type Page } from "@playwright/test";
import type { WorkspaceDocument } from "../../src/domain/types";
import { exportWorkspaceToVault } from "../../src/vault";

async function waitSaved(page: Page) {
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved", { timeout: 15000 });
}

async function readWorkspaceFromIndexedDb(page: Page): Promise<WorkspaceDocument> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const transaction = database.transaction("workspace", "readonly");
    const workspace = await new Promise<WorkspaceDocument>((resolve, reject) => {
      const request = transaction.objectStore("workspace").get("current");
      request.addEventListener("success", () => resolve(request.result as WorkspaceDocument), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    return workspace;
  });
}

async function activateFakeVault(page: Page, workspace: WorkspaceDocument) {
  return page.evaluate(async (document) => {
    const activated = await window.actCanvasRuntime.vault.activateFakeVaultSession(document, null);
    if (!activated.ok) throw new Error(activated.message);
    return activated;
  }, workspace);
}

test("shows authority source in topbar and workspace menu", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  await expect(page.locator("#authoritySourceLabel")).toContainText("IndexedDB");
  await page.locator("#workspaceButton").click();
  await expect(page.locator("#workspaceAuthorityState")).toContainText("IndexedDB");
});

test("vault authority switch stays hidden while feature is disabled", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  await page.locator("#workspaceButton").click();
  await expect(page.locator("[data-workspace-action='switch-vault-mode']")).toBeHidden();
  await expect(page.locator("#vaultExperimentalBadge")).toBeHidden();
});

test("dogfood URL reveals vault controls and experimental badge", async ({ page }) => {
  await page.goto("/?vaultAuthority=1");
  await waitSaved(page);
  await expect(page.locator("#vaultExperimentalBadge")).toBeVisible();
  await page.locator("#workspaceButton").click();
  await expect(page.locator("[data-workspace-action='switch-vault-mode']")).toBeVisible();
});

test("reconnect banner fits 390px viewport without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?vaultAuthority=1");
  await waitSaved(page);
  await page.evaluate(() => {
    window.actCanvasRuntime.vault.simulateReconnectRequiredForTest("窄屏测试目录", "permission-required");
  });
  await expect(page.locator("#vaultReconnectBanner")).toBeVisible();
  await expect(page.locator("#vaultReconnectButton")).toBeVisible();
  await expect(page.locator("#vaultSwitchLegacyButton")).toBeVisible();
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth > root.clientWidth + 1;
  });
  expect(overflow).toBe(false);
});

test("reconnect banner does not recurse or throw page errors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/?vaultAuthority=1");
  await waitSaved(page);
  await page.evaluate(() => {
    window.actCanvasRuntime.vault.simulateReconnectRequiredForTest("递归检测", "permission-required");
  });
  await expect(page.locator("#vaultReconnectBanner")).toBeVisible();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "error");
  await page.waitForTimeout(300);
  expect(pageErrors.some((message) => /Maximum call stack|RangeError/i.test(message))).toBe(false);
});

test("blocked reconnect edits mark pending changes for beforeunload", async ({ page }) => {
  await page.goto("/?vaultAuthority=1");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const pending = await page.evaluate((document) => {
    window.actCanvasRuntime.vault.simulateReconnectRequiredForTest("dirty-test", "permission-required");
    const edited = {
      ...document,
      projects: [{ ...document.projects[0], name: "阻断期编辑" }]
    };
    window.actCanvasRuntime.save(edited);
    return window.actCanvasRuntime.hasPendingChanges();
  }, workspace);
  expect(pending).toBe(true);
});

test("canceling legacy switch during blocked state keeps current document", async ({ page }) => {
  await page.goto("/?vaultAuthority=1");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  await page.evaluate((document) => {
    window.actCanvasRuntime.vault.simulateReconnectRequiredForTest("cancel-switch", "permission-required");
    const edited = {
      ...document,
      projects: [{ ...document.projects[0], name: "取消切换保留" }]
    };
    window.actCanvasRuntime.save(edited);
    window.confirm = () => false;
  }, workspace);
  await page.locator("#vaultSwitchLegacyButton").click();
  const status = await page.evaluate(() => ({
    blocked: window.actCanvasRuntime.vault.getState().saveBlocked,
    pending: window.actCanvasRuntime.hasPendingChanges(),
    mode: window.actCanvasRuntime.vault.getMode()
  }));
  expect(status.blocked).toBe(true);
  expect(status.pending).toBe(true);
  expect(status.mode).toBe("vault");
});

test("accepting legacy switch replaces document after blocked dirty confirm", async ({ page }) => {
  await page.goto("/?vaultAuthority=1");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const originalName = workspace.projects[0]?.name ?? "";
  await page.evaluate((document) => {
    window.actCanvasRuntime.vault.simulateReconnectRequiredForTest("accept-switch", "permission-required");
    const edited = {
      ...document,
      projects: [{ ...document.projects[0], name: "应被丢弃的阻断编辑" }]
    };
    window.actCanvasRuntime.save(edited);
    window.confirm = () => true;
  }, workspace);
  await page.locator("#vaultSwitchLegacyButton").click();
  await expect(page.locator("#authoritySourceLabel")).toContainText("IndexedDB");
  await expect(page.locator("#saveState")).not.toHaveAttribute("data-status", "error");
  await expect(page.locator("#workspaceStorageState")).toHaveText("已开启");
  const after = await readWorkspaceFromIndexedDb(page);
  expect(after.projects[0]?.name).toBe(originalName);
  expect(after.projects[0]?.name).not.toBe("应被丢弃的阻断编辑");
  const pending = await page.evaluate(() => window.actCanvasRuntime.hasPendingChanges());
  expect(pending).toBe(false);
});

  test("legacy workspace can export vault experimentally", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const result = await page.evaluate(async (document) => {
    return window.actCanvasRuntime.vault.exportLegacyWorkspace(document, { confirmed: true });
  }, workspace);
  expect(result.ok).toBe(true);
  expect(result.fileCount).toBeGreaterThan(0);
});

test("vault export shows ZIP exclusion warnings before download", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const transaction = database.transaction("workspace", "readwrite");
    const workspace = await new Promise<WorkspaceDocument>((resolve, reject) => {
      const request = transaction.objectStore("workspace").get("current");
      request.addEventListener("success", () => resolve(request.result as WorkspaceDocument), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    workspace.revision = 9;
    if (workspace.projects?.[0]?.storyBlocks?.[0]) {
      workspace.projects[0].storyBlocks[0].aiOptimization = {
        sourceCanvasId: "canvas-1",
        sourceBlockIds: ["block-1"],
        sourceItemId: "item-1"
      };
    }
    transaction.objectStore("workspace").put(workspace, "current");
    await new Promise((resolve, reject) => {
      transaction.addEventListener("complete", () => resolve(undefined), { once: true });
      transaction.addEventListener("error", () => reject(transaction.error), { once: true });
    });
  });
  await page.reload();
  await waitSaved(page);
  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='export-vault']").click();
  await expect(page.locator("#vaultExportWarningModal")).toBeVisible();
  await expect(page.locator("#vaultExportWarningList")).toContainText("aiOptimization");
  await expect(page.locator("#vaultExportWarningList")).toContainText("revision");
  await page.locator("[data-vault-export-action='confirm']").click();
  await expect(page.locator("#vaultExportWarningModal")).toBeHidden();
});

test("fake vault session flows through WorkspaceSession without manual state dispatch", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  await activateFakeVault(page, workspace);
  await expect(page.locator("#authoritySourceLabel")).toContainText("测试适配器");
});

test("switching back to legacy reloads indexeddb workspace document", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  await activateFakeVault(page, workspace);
  await page.evaluate(async () => {
    const legacy = await window.actCanvasRuntime.vault.switchToLegacyMode();
    if (!legacy) throw new Error("legacy reload failed");
  });
  await expect(page.locator("#authoritySourceLabel")).toContainText("IndexedDB");
});

test("external change on fake repo surfaces conflict banner through real sync", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const exported = exportWorkspaceToVault(workspace);
  const sceneFile = exported.fileSet.files[0];
  await activateFakeVault(page, workspace);
  await page.evaluate(
    ({ path, content }) => {
      window.actCanvasRuntime.vault.markDirty();
      window.actCanvasRuntime.vault.simulateTestVaultExternalWrite(path, `${content}\n<!-- external -->`);
    },
    { path: sceneFile.path.toString(), content: sceneFile.content }
  );
  await page.waitForFunction(() => {
    const state = window.actCanvasRuntime.vault.getState();
    return Boolean(state.sync?.conflict?.conflicts?.length || state.sync?.invalidFiles?.length);
  });
  await expect(page.locator("#vaultConflictBanner")).toBeVisible();
});

test("vault conflict modal offers three resolution actions", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const exported = exportWorkspaceToVault(workspace);
  const sceneFile = exported.fileSet.files.find((f) => f.path.toString().includes("场景")) ?? exported.fileSet.files[0];
  await activateFakeVault(page, workspace);
  await page.evaluate(
    ({ path, content }) => {
      window.actCanvasRuntime.vault.markDirty();
      window.actCanvasRuntime.vault.simulateTestVaultExternalWrite(path, `${content}\n<!-- external -->`);
    },
    { path: sceneFile.path.toString(), content: sceneFile.content }
  );
  await page.waitForFunction(() => Boolean(window.actCanvasRuntime.vault.getState().sync?.conflict?.conflicts?.length));
  await expect(page.locator("#vaultConflictModal")).toBeVisible();
  await expect(page.locator("[data-vault-conflict-action='accept-external']")).toBeVisible();
  await expect(page.locator("[data-vault-conflict-action='overwrite-external']")).toBeVisible();
  await expect(page.locator("[data-vault-conflict-action='save-local-copy']")).toBeVisible();
});

async function setupVaultConflict(page: Page, workspace: WorkspaceDocument) {
  const exported = exportWorkspaceToVault(workspace);
  const sceneFile = exported.fileSet.files.find((f) => f.path.toString().includes("场景")) ?? exported.fileSet.files[0];
  await activateFakeVault(page, workspace);
  await page.evaluate(
    ({ path, content }) => {
      window.actCanvasRuntime.vault.markDirty();
      window.actCanvasRuntime.vault.simulateTestVaultExternalWrite(path, `${content}\n<!-- external -->`);
    },
    { path: sceneFile.path.toString(), content: sceneFile.content }
  );
  await page.waitForFunction(() => Boolean(window.actCanvasRuntime.vault.getState().sync?.conflict?.conflicts?.length));
  await expect(page.locator("#vaultConflictModal")).toBeVisible();
  return { scenePath: sceneFile.path.toString(), externalMarker: "<!-- external -->" };
}

test("accept external clears conflict and applies disk version", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const { scenePath, externalMarker } = await setupVaultConflict(page, workspace);
  await page.locator("[data-vault-conflict-action='accept-external']").click();
  await page.waitForFunction(() => !window.actCanvasRuntime.vault.hasVaultConflict());
  const status = await page.evaluate((path) => ({
    dirty: window.actCanvasRuntime.vault.isVaultDirty(),
    conflict: window.actCanvasRuntime.vault.hasVaultConflict(),
    disk: window.actCanvasRuntime.vault.readTestVaultFile(path)
  }), scenePath);
  expect(status.dirty).toBe(false);
  expect(status.conflict).toBe(false);
  expect(status.disk).toContain(externalMarker);
});

test("overwrite external clears conflict and writes local version to disk", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const { scenePath, externalMarker } = await setupVaultConflict(page, workspace);
  await page.locator("[data-vault-conflict-action='overwrite-external']").click();
  await page.waitForFunction(() => !window.actCanvasRuntime.vault.hasVaultConflict());
  const status = await page.evaluate(
    ({ path, marker }) => ({
      dirty: window.actCanvasRuntime.vault.isVaultDirty(),
      conflict: window.actCanvasRuntime.vault.hasVaultConflict(),
      disk: window.actCanvasRuntime.vault.readTestVaultFile(path)
    }),
    { path: scenePath, marker: externalMarker }
  );
  expect(status.dirty).toBe(false);
  expect(status.conflict).toBe(false);
  expect(status.disk).not.toContain(externalMarker);
});

test("save local copy accepts external version and clears conflict", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const { scenePath, externalMarker } = await setupVaultConflict(page, workspace);
  const snapshotsBefore = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const transaction = database.transaction("snapshots", "readonly");
    return new Promise<number>((resolve, reject) => {
      const request = transaction.objectStore("snapshots").count();
      request.addEventListener("success", () => resolve(request.result as number), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
  });
  await page.locator("[data-vault-conflict-action='save-local-copy']").click();
  await page.waitForFunction(() => !window.actCanvasRuntime.vault.hasVaultConflict());
  const status = await page.evaluate((path) => ({
    dirty: window.actCanvasRuntime.vault.isVaultDirty(),
    conflict: window.actCanvasRuntime.vault.hasVaultConflict(),
    disk: window.actCanvasRuntime.vault.readTestVaultFile(path)
  }), scenePath);
  const snapshotsAfter = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const transaction = database.transaction("snapshots", "readonly");
    return new Promise<number>((resolve, reject) => {
      const request = transaction.objectStore("snapshots").count();
      request.addEventListener("success", () => resolve(request.result as number), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
  });
  expect(status.dirty).toBe(false);
  expect(status.conflict).toBe(false);
  expect(status.disk).toContain(externalMarker);
  expect(snapshotsAfter).toBeGreaterThan(snapshotsBefore);
});

test("illegal external file cannot be accepted", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const workspace = await readWorkspaceFromIndexedDb(page);
  const exported = exportWorkspaceToVault(workspace);
  const sceneFile = exported.fileSet.files.find((f) => f.path.toString().includes("场景")) ?? exported.fileSet.files[0];
  await activateFakeVault(page, workspace);
  await page.evaluate(
    ({ path }) => {
      window.actCanvasRuntime.vault.markDirty();
      window.actCanvasRuntime.vault.simulateTestVaultExternalWrite(path, "not valid vault markdown");
    },
    { path: sceneFile.path.toString() }
  );
  await page.waitForFunction(() => Boolean(window.actCanvasRuntime.vault.getState().sync?.conflict?.conflicts?.length));
  const result = await page.evaluate(async (document) => {
    return window.actCanvasRuntime.vault.resolveConflict("accept-external", document);
  }, workspace);
  expect(result.ok).toBe(false);
  expect(await page.evaluate(() => window.actCanvasRuntime.vault.hasVaultConflict())).toBe(true);
});

test("closed story drawer is not tab focusable", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const focusableWhenClosed = await page.evaluate(() => {
    const drawer = document.querySelector("#detailDrawer");
    if (!drawer) return -1;
    return Array.from(
      drawer.querySelectorAll(
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])"
      )
    ).filter((element) => {
      if (!(element instanceof HTMLElement)) return false;
      if (drawer.hasAttribute("inert")) return false;
      if (element.tabIndex === -1) return false;
      return element.offsetParent !== null;
    }).length;
  });
  expect(focusableWhenClosed).toBe(0);
});

test("vault workspace fits 390px viewport without page-level horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await waitSaved(page);
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth > root.clientWidth + 1;
  });
  expect(overflow).toBe(false);
});

test("large branch canvas keeps dom nodes and edges under render budget", async ({ page }) => {
  await page.goto("/");
  await waitSaved(page);
  const metrics = await page.evaluate(() => {
    const budget = window.actCanvasRuntime.branchCanvasRenderBudget(500, 900);
    return {
      truncated: budget.truncated,
      renderedNodes: budget.renderedNodeCount,
      renderedEdges: budget.renderedEdgeCount,
      maxNodes: window.actCanvasRuntime.branchCanvasMaxRenderedNodes,
      maxEdges: window.actCanvasRuntime.branchCanvasMaxRenderedEdges
    };
  });
  expect(metrics.truncated).toBe(true);
  expect(metrics.renderedNodes).toBeLessThanOrEqual(metrics.maxNodes);
  expect(metrics.renderedEdges).toBeLessThanOrEqual(metrics.maxEdges);
});
