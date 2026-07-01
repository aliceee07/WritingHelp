import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function enterStoryCanvas(page: Page) {
  await page.locator('.main-nav [data-nav-toggle^="story:"]').first().click();
  await openStorySection(page, "canvas");
}

async function openStorySection(page: Page, target: string) {
  await page
    .locator(`.main-nav .nav-subentry[data-nav-space="story"][data-nav-target="${target}"]`)
    .first()
    .click();
}

test("starts without console errors and reports a successful local save", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");

  await expect(page.locator("#projectNameLabel")).toHaveText("玉佩副本");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await expect(page.locator("#saveState strong")).toHaveText("已保存");
  expect(errors).toEqual([]);
});

test("shows the canvas switcher menu above the toolbar", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.locator("#canvasSwitcher").click();
  await expect(page.locator("#canvasMenu")).toBeVisible();

  const menuIsOnTop = await page.evaluate(() => {
    const menu = document.querySelector("#canvasMenu");
    const toolbar = document.querySelector(".toolbar");
    if (!(menu instanceof HTMLElement) || !(toolbar instanceof HTMLElement)) return false;
    const menuRect = menu.getBoundingClientRect();
    const toolbarRect = toolbar.getBoundingClientRect();
    const x = menuRect.left + Math.min(40, menuRect.width / 2);
    const overlapTop = Math.max(menuRect.top, toolbarRect.top);
    const overlapBottom = Math.min(menuRect.bottom, toolbarRect.bottom);
    if (overlapBottom <= overlapTop) return false;
    const topElement = document.elementFromPoint(x, (overlapTop + overlapBottom) / 2);
    return Boolean(topElement?.closest("#canvasMenu"));
  });

  expect(menuIsOnTop).toBe(true);
});

test("does not claim success when browser storage rejects writes", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      value: {
        open() {
          throw new DOMException("database unavailable", "InvalidStateError");
        }
      }
    });
  });

  await page.goto("/");

  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "error");
  await expect(page.locator("#saveState strong")).toHaveText("保存失败");
  await expect(page.locator("#workspaceStorageState")).toHaveText("不可用");
});

test("keeps corrupt workspace data untouched and enters recovery mode", async ({ page }) => {
  const corruptPayload = '{"projects":[';
  await page.addInitScript((payload) => {
    localStorage.setItem("actcanvas.workspace.v6", payload);
  }, corruptPayload);

  await page.goto("/");

  await expect(page.locator("#recoveryModal")).toBeVisible();
  await expect(page.locator("#saveState strong")).toHaveText("已暂停保存");
  await expect(page.locator("#exportRecoveryDataButton")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("actcanvas.workspace.v6"))).toBe(corruptPayload);
});

test("persists edits in IndexedDB and restores them after reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='project-settings']").click();
  await page.locator("#projectNameInput").fill("本地持久化验证");
  await page.locator("#saveProjectButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await expect(page.locator("#projectNameLabel")).toHaveText("本地持久化验证");
});

test("exposes project information editing and saves a long script synopsis", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  const synopsis =
    "这是剧本总简介，用于说明故事背景、主要人物目标、核心冲突和最终走向。".repeat(6);
  expect(synopsis.length).toBeGreaterThan(160);

  // #projectInfoButton has a persistent `hidden` attribute (display:none !important via CSS);
  // project settings are accessed through the workspace button menu instead.
  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='project-settings']").click();
  await expect(page.locator("#projectModalTitle")).toHaveText("编辑作品信息");
  await expect(page.getByText("剧本总简介", { exact: true })).toBeVisible();
  await page.locator("#projectLoglineInput").fill(synopsis);
  await page.locator("#saveProjectButton").click();

  await enterStoryCanvas(page);
  await expect(page.locator(".branch-story-header > div:first-child > p")).toHaveText(synopsis);
  await page.evaluate(() => window.actCanvasRuntime.flush());
  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await expect(page.locator(".branch-story-header > div:first-child > p")).toHaveText(synopsis);
});

test("upgrades the saved jade dungeon to the five-act deep-door revision", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const readTransaction = database.transaction("workspace", "readonly");
    const workspace = await new Promise<any>((resolve, reject) => {
      const request = readTransaction.objectStore("workspace").get("current");
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const project = workspace.projects.find((candidate: any) => candidate.id === "project-jade-dungeon");
    project.logline = "旧版玉佩副本";
    delete project.contentRevision;
    project.notes = project.notes.filter((note: any) => note.id !== "jade-note-revision");
    project.storyBlocks.find((block: any) => block.id === "jade-vault-not-treasure").title =
      "旧版宝库节点";
    project.storyBlocks.push({
      id: "jade-he-ledger",
      title: "密账中的开门人",
      summary: "旧版剧情",
      characters: ["player", "elder"],
      emotion: -3,
      theory: "坏人逼近",
      notes: ""
    });
    project.canvases[0].nodes.push({
      id: "node-jade-he-ledger-history",
      blockId: "jade-he-ledger",
      kind: "story",
      lane: 1,
      step: 10,
      act: 4
    });
    project.characters.push({
      id: "character-ai-preserved",
      name: "AI保留角色",
      short: "AI",
      color: "#667788",
      role: "AI角色",
      goal: "",
      conflict: "",
      arc: "",
      aiOptimization: { sourceCanvasId: "canvas-jade-branch" }
    });
    project.storyBlocks.push({
      id: "block-ai-preserved",
      title: "AI保留剧情",
      summary: "用于验证还原原稿时不会删除 AI 结果。",
      characters: ["character-ai-preserved"],
      emotion: 0,
      theory: "未标记",
      notes: "【AI优化】保留",
      aiOptimization: {
        sourceCanvasId: "canvas-jade-branch",
        sourceBlockIds: ["jade-opening"],
        sourceItemId: "node-jade-opening"
      }
    });
    project.canvases.push({
      id: "canvas-ai-preserved",
      name: "AI优化画布",
      type: "linear",
      acts: structuredClone(project.canvases[0].acts),
      placements: [
        {
          id: "placement-ai-preserved",
          blockId: "block-ai-preserved",
          act: 0,
          order: 0
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      aiOptimization: {
        sourceCanvasId: "canvas-jade-branch",
        scope: "branch-path",
        model: "test-model",
        createdAt: new Date().toISOString()
      }
    });
    project.canvases[0].acts = project.canvases[0].acts.map((act: any, index: number) => ({
      ...act,
      title: `旧版第${index + 1}幕`
    }));

    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("workspace", "readwrite");
      transaction.objectStore("workspace").put(workspace, "current");
      transaction.addEventListener("complete", () => resolve(), { once: true });
      transaction.addEventListener("error", () => reject(transaction.error), { once: true });
    });
    database.close();
  });

  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  const upgraded = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const readStore = async (storeName: string, key?: string) => {
      const transaction = database.transaction(storeName, "readonly");
      return new Promise<any>((resolve, reject) => {
        const store = transaction.objectStore(storeName);
        const request = key ? store.get(key) : store.getAll();
        request.addEventListener("success", () => resolve(request.result), { once: true });
        request.addEventListener("error", () => reject(request.error), { once: true });
      });
    };
    const workspace = await readStore("workspace", "current");
    const snapshots = await readStore("snapshots");
    database.close();
    const project = workspace.projects.find((candidate: any) => candidate.id === "project-jade-dungeon");
    return {
      acts: project.canvases[0].acts.map((act: any) => act.title),
      blockIds: project.storyBlocks.map((block: any) => block.id),
      blockTitles: project.storyBlocks.map((block: any) => block.title),
      characterNames: project.characters.map((character: any) => character.name),
      canvasNames: project.canvases.map((canvas: any) => canvas.name),
      sourceNodeCount: project.canvases[0].nodes.length,
      historyNodeCount: project.canvases.find(
        (canvas: any) => canvas.id === "canvas-jade-history-20260612"
      )?.nodes.length,
      historyBlockTitles: project.storyBlocks
        .filter((block: any) => block.id.startsWith("jade-history-20260612-block-"))
        .map((block: any) => block.title),
      revision: project.contentRevision,
      snapshotReasons: snapshots.map((snapshot: any) => snapshot.reason)
    };
  });

  expect(upgraded.acts).toEqual(["旧戏", "疑痕", "深门", "烬迹", "归处"]);
  expect(upgraded.blockIds).toContain("jade-vault-not-treasure");
  expect(upgraded.blockIds).not.toContain("jade-he-ledger");
  expect(upgraded.blockTitles).toContain("白行舟分支");
  expect(upgraded.blockIds).toContain("block-ai-preserved");
  expect(upgraded.characterNames).toContain("AI保留角色");
  expect(upgraded.canvasNames).toContain("AI优化画布");
  expect(upgraded.canvasNames).toContain("玉门余烬 · 历史画布");
  expect(upgraded.sourceNodeCount).toBe(11);
  expect(upgraded.historyNodeCount).toBe(12);
  expect(upgraded.historyBlockTitles).toContain("密账中的开门人");
  expect(upgraded.revision).toBe("restored-manuscript-2026-06-12");
  expect(upgraded.snapshotReasons).toContain("玉佩副本剧情更新前");
});

test("adds a branch node without overlap and supports workspace-level undo", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.locator('[data-add-after="node-jade-opening"]').click();
  await page.locator("#branchNodeTitleInput").fill("新增验证节点");
  await page.locator("#saveBranchNodeButton").click();

  const duplicatePositions = await page.locator("[data-branch-node]").evaluateAll((nodes) => {
    const positions = new Map<string, number>();
    for (const node of nodes as HTMLElement[]) {
      const key = `${node.style.left},${node.style.top}`;
      positions.set(key, (positions.get(key) || 0) + 1);
    }
    return [...positions.values()].filter((count) => count > 1);
  });
  expect(duplicatePositions).toEqual([]);
  await expect(page.getByText("新增验证节点", { exact: true })).toBeVisible();

  await page.locator("#undoButton").click();
  await expect(page.getByText("新增验证节点", { exact: true })).toHaveCount(0);

  await page.locator("#redoButton").click();
  await expect(page.getByText("新增验证节点", { exact: true })).toBeVisible();
});

test("reconnects existing branch nodes after deleting a middle story block", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await page.locator('[data-edit-branch-block="node-jade-empty-case"]').click();
  await page.locator("#deleteBlock").click();
  await page.locator("#confirmDeleteBlockButton").click();
  await expect(page.locator('[data-branch-node="node-jade-empty-case"]')).toHaveCount(0);

  await page.locator('[data-add-after="node-jade-commission"]').click();
  await page.locator('[data-node-source="connect"]').click();
  await page.locator("#branchExistingNodeInput").selectOption("node-jade-relative");
  await page.locator("#saveBranchNodeButton").click();
  await expect(
    page.locator(
      '[data-edge-from="node-jade-commission"][data-edge-to="node-jade-relative"]'
    )
  ).toHaveCount(1);
  const horizontalGap = await page.evaluate(() => {
    const from = document
      .querySelector('[data-branch-node="node-jade-commission"]')
      ?.getBoundingClientRect();
    const to = document
      .querySelector('[data-branch-node="node-jade-relative"]')
      ?.getBoundingClientRect();
    return from && to ? Math.round(to.left - from.left) : null;
  });
  expect(horizontalGap).toBe(310);
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await expect(
    page.locator(
      '[data-edge-from="node-jade-commission"][data-edge-to="node-jade-relative"]'
    )
  ).toHaveCount(1);
});

test("keeps reused blocks off-canvas and reconnects a new branch to an existing main node", async ({
  page
}) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await openStorySection(page, "blocks");
  await page.locator("#sectionAddButton").click();
  await page.locator("#blockTitle").fill("库中未上画布剧情");
  await page.locator("#saveBlock").click();

  await openStorySection(page, "canvas");
  const initialNodeCount = await page.locator("[data-branch-node]").count();
  await page.locator('[data-add-after="node-jade-purpose-clue"]').click();
  await page.locator('[data-node-source="reuse"]').click();
  await expect(page.locator("#branchStoryBlockInput option")).toHaveCount(1);
  await expect(page.locator("#branchStoryBlockInput")).toContainText("库中未上画布剧情");
  await expect(page.locator("#branchStoryBlockInput")).not.toContainText("逆水行舟");

  await page.locator('[data-node-source="new"]').click();
  await page.locator("#branchNodeTitleInput").fill("临时分支");
  await page.locator("#branchNodeSummaryInput").fill("从这里绕行后重新回到主线路。");
  await page.locator("#branchLaneInput").selectOption("new");
  await page.locator("#saveBranchNodeButton").click();

  const branchNode = page.locator("[data-branch-node]").filter({ hasText: "临时分支" });
  await expect(branchNode).toHaveCount(1);
  const branchNodeId = await branchNode.getAttribute("data-branch-node");
  expect(branchNodeId).toBeTruthy();
  await branchNode.locator("[data-add-after]").click();
  await expect(page.locator('[data-node-source="reuse"]')).toBeEnabled();
  await page.locator('[data-node-source="connect"]').click();
  await expect(page.locator("#branchNodeCreationOptions")).toBeHidden();
  await expect(page.locator("#branchExistingNodeInput")).toContainText("主线路 · 逆水行舟");
  await page.locator("#branchExistingNodeInput").selectOption("node-jade-shenzhao-loses-control");
  await page.locator("#branchEdgeLabelInput").fill("回到主线路");
  await page.locator("#saveBranchNodeButton").click();

  await expect(page.locator("[data-branch-node]")).toHaveCount(initialNodeCount + 1);
  await expect(
    page.locator('[data-branch-node="node-jade-shenzhao-loses-control"]')
  ).toHaveCount(1);
  await expect(
    page.locator(
      `[data-edge-from="${branchNodeId}"][data-edge-to="node-jade-shenzhao-loses-control"]`
    )
  ).toHaveCount(1);
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
});

test("keeps shared story block content consistent across canvases", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.locator('[data-edit-branch-block="node-jade-opening"]').click();
  await page.locator("#blockTitle").fill("跨画布共享标题");
  await page.locator("#saveBlock").click();

  await page.locator("#canvasSwitcher").click();
  await page.locator("#newCanvasButton").click();
  await page.locator("#canvasNameInput").fill("共享内容线性稿");
  await page.locator("#canvasSourceInput").selectOption("current");
  await page.locator("#saveCanvasButton").click();

  await expect(page.getByText("跨画布共享标题", { exact: true })).toBeVisible();
  await page.getByText("跨画布共享标题", { exact: true }).dblclick();
  await page.locator("#removeBlock").click();
  await expect(page.getByText("跨画布共享标题", { exact: true })).toHaveCount(0);

  await openStorySection(page, "blocks");
  await expect(page.getByText("跨画布共享标题", { exact: true })).toBeVisible();
});

test("rejects invalid imports without replacing the current workspace", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await page.locator("#workspaceImportInput").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"notProjects":[]}')
  });

  await expect(page.locator("#projectNameLabel")).toHaveText("玉佩副本");
  await expect(page.locator("#toast")).toContainText("导入失败");
});

test("exports a valid JSON backup that can restore the workspace", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='project-settings']").click();
  await page.locator("#projectNameInput").fill("JSON 备份验证");
  await page.locator("#saveProjectButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("#workspaceButton").click();
  const downloadPromise = page.waitForEvent("download");
  await page.locator("[data-workspace-action='export']").click();
  await page.waitForTimeout(100);
  expect(pageErrors).toEqual([]);
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^ActCanvas-作品备份-\d{4}-\d{2}-\d{2}\.json$/);

  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  const backup = JSON.parse(await readFile(downloadPath as string, "utf8"));
  expect(backup).toMatchObject({
    format: "actcanvas-workspace",
    appVersion: "0.2.0",
    schemaVersion: 8
  });
  expect(backup.exportedAt).toEqual(expect.any(String));
  expect(backup.workspace.projects).toEqual(
    expect.arrayContaining([expect.objectContaining({ name: "JSON 备份验证" })])
  );
  expect(
    await page.evaluate((workspace) => window.actCanvasRuntime.validate(workspace).valid, backup.workspace)
  ).toBe(true);

  // The incremental merge skips projects with the same ID, so delete the project first
  // to allow the backup to be re-imported as a new entry.
  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='delete-project']").click();
  await page.locator("#confirmDeleteProjectButton").click();
  await expect(page.locator("#projectNameLabel")).toHaveText("尚无画布");

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#workspaceImportInput").setInputFiles(downloadPath as string);

  await expect(page.locator("#projectNameLabel")).toHaveText("JSON 备份验证");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
});

test("downloads the current story as a readable Markdown manuscript", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("#workspaceButton").click();
  const downloadPromise = page.waitForEvent("download");
  await page.locator("[data-workspace-action='export-manuscript']").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("玉佩副本-玉门余烬-故事文稿.md");

  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  const manuscript = await readFile(downloadPath as string, "utf8");
  expect(manuscript).toContain("# 玉佩副本");
  expect(manuscript).toContain("## 角色介绍");
  expect(manuscript).toContain("## 第一幕 · 旧戏");
  expect(manuscript).toContain("## 第五幕 · 归处");
  expect(manuscript).toContain("当前体验路径");
  expect(manuscript).toContain("- 内在冲突：未填写");
  expect(manuscript).toContain("白家次子/沈青萝旧爱/表面疯癫/内在清醒");
  expect(manuscript).toContain("白行舟分支");
  expect(manuscript).toContain("门前争执");
  expect(manuscript).toContain("逆水行舟");
  expect(manuscript).toContain("冥府探秘");
  expect(manuscript).toContain("并肩作战");
  expect(manuscript).toContain("### 1. 结局");
  expect(manuscript).not.toContain("密账中的开门人");
});

test("restores a project from the local snapshot created before deletion", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='delete-project']").click();
  await page.locator("#confirmDeleteProjectButton").click();
  await expect(page.locator("#projectNameLabel")).toHaveText("尚无画布");

  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='snapshots']").click();
  await expect(page.locator("#snapshotModal")).toBeVisible();
  await expect(page.locator(".snapshot-row").first()).toContainText("删除作品前");
  await expect(page.locator(".snapshot-row").first()).toContainText("1 个戏剧作品 · 0 个游戏文案");
  await page.locator(".snapshot-row [data-restore-snapshot]").first().click();

  await expect(page.locator("#projectNameLabel")).toHaveText("玉佩副本");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
});

test("exposes deletion from a story project's overview details", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="story"]').click();
  await page.locator('#canvasStage [data-hub-item="story"]').click();
  await expect(page.locator('[data-hub-action="delete-project"]')).toBeVisible();
  await page.locator('[data-hub-action="delete-project"]').click();
  await expect(page.locator("#deleteProjectModal")).toBeVisible();
  await expect(page.locator("#deleteProjectModal")).toContainText("玉佩副本");
});

test("keeps the application chrome and detail drawer inside a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  const initialMetrics = await page.evaluate(() => ({
    bodyWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
    topbarRight: document.querySelector(".topbar")?.getBoundingClientRect().right || 0
  }));
  expect(initialMetrics.bodyWidth).toBeLessThanOrEqual(initialMetrics.viewportWidth);
  expect(initialMetrics.topbarRight).toBeLessThanOrEqual(initialMetrics.viewportWidth);

  await enterStoryCanvas(page);
  await page.locator('[data-edit-branch-block="node-jade-opening"]').click();
  await expect(page.locator("#detailDrawer")).toHaveClass(/open/);
  const drawerBox = await page.locator("#detailDrawer").boundingBox();
  expect(drawerBox?.x).toBeGreaterThanOrEqual(0);
  expect(drawerBox?.width).toBeLessThanOrEqual(390.5);
});

test("keeps character drafts open when clicking the backdrop or pressing Escape", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await openStorySection(page, "characters");
  await page.locator("#sectionAddButton").click();
  await page.locator("#characterNameInput").fill("未保存角色草稿");

  await page.mouse.click(8, 8);
  await expect(page.locator("#characterModal")).toBeVisible();
  await expect(page.locator("#characterNameInput")).toHaveValue("未保存角色草稿");

  await page.keyboard.press("Escape");
  await expect(page.locator("#characterModal")).toBeVisible();
  await expect(page.locator("#characterNameInput")).toHaveValue("未保存角色草稿");

  await page.locator("#characterModal header [data-close-character-modal]").click();
  await expect(page.locator("#characterModal")).toBeHidden();
});

test("keeps story block drafts open during outside clicks and text undo", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.locator('[data-edit-branch-block="node-jade-opening"]').click();
  await page.locator("#blockTitle").fill("未保存剧情块草稿");

  await page.mouse.click(8, 8);
  await expect(page.locator("#detailDrawer")).toHaveClass(/open/);
  await expect(page.locator("#blockTitle")).toHaveValue("未保存剧情块草稿");

  await page.keyboard.press("Escape");
  await expect(page.locator("#detailDrawer")).toHaveClass(/open/);

  await page.locator("#blockTitle").press("Control+z");
  await expect(page.locator("#detailDrawer")).toHaveClass(/open/);

  await page.locator("#closeDrawer").click();
  await expect(page.locator("#detailDrawer")).not.toHaveClass(/open/);
});

test("bulk deletes story blocks and characters with one undo per batch", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await openStorySection(page, "blocks");
  const initialBlockCount = await page.locator(".block-library-card").count();
  await page.locator("#sectionBulkButton").click();
  await expect(page.locator(".batch-selection-bar")).toBeVisible();
  await page.locator("[data-batch-select-block]").nth(0).click();
  await page.locator("[data-batch-select-block]").nth(1).click();
  await expect(page.locator(".batch-selection-bar")).toContainText("已选择 2 项");
  await page.locator("[data-open-bulk-delete]").click();
  await expect(page.locator("#bulkDeleteModal")).toBeVisible();
  await expect(page.locator("#bulkDeleteSummary")).toHaveText("已选择 2 个剧情块");
  await page.locator("#confirmBulkDeleteButton").click();
  await expect(page.locator(".block-library-card")).toHaveCount(initialBlockCount - 2);

  await page.locator("#undoButton").click();
  await expect(page.locator(".block-library-card")).toHaveCount(initialBlockCount);

  await openStorySection(page, "characters");
  const initialCharacterCount = await page.locator(".character-card").count();
  await page.locator("#sectionBulkButton").click();
  await page.locator("[data-batch-select-character]").nth(0).click();
  await page.locator("[data-batch-select-character]").nth(1).click();
  await page.locator("[data-open-bulk-delete]").click();
  await expect(page.locator("#bulkDeleteSummary")).toHaveText("已选择 2 个角色");
  await page.locator("#confirmBulkDeleteButton").click();
  await expect(page.locator(".character-card")).toHaveCount(initialCharacterCount - 2);

  await page.locator("#undoButton").click();
  await expect(page.locator(".character-card")).toHaveCount(initialCharacterCount);
});

async function readWorkspaceRevision(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const transaction = database.transaction("workspace", "readonly");
    const workspace = await new Promise<Record<string, unknown> | undefined>((resolve, reject) => {
      const request = transaction.objectStore("workspace").get("current");
      request.addEventListener("success", () => resolve(request.result as Record<string, unknown>), {
        once: true
      });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    return Number(workspace?.revision || 0);
  });
}

async function readActiveProjectName(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("actcanvas", 1);
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const transaction = database.transaction("workspace", "readonly");
    const workspace = await new Promise<any>((resolve, reject) => {
      const request = transaction.objectStore("workspace").get("current");
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error), { once: true });
    });
    const project = workspace?.projects?.find(
      (candidate: { id: string }) => candidate.id === workspace.activeProjectId
    );
    return String(project?.name || "");
  });
}

test("does not increment revision when navigating, zooming, or switching views", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.evaluate(() => window.actCanvasRuntime.flush());

  const revisionBefore = await readWorkspaceRevision(page);
  const projectNameBefore = await readActiveProjectName(page);

  await page.locator("#zoomIn").click();
  await page.locator("#zoomOut").click();
  await openStorySection(page, "characters");
  await openStorySection(page, "canvas");
  await page.locator("#canvasSwitcher").click();
  await expect(page.locator("#canvasMenu")).toBeVisible();
  await page.evaluate(() => window.actCanvasRuntime.flush());

  expect(await readWorkspaceRevision(page)).toBe(revisionBefore);
  expect(await readActiveProjectName(page)).toBe(projectNameBefore);
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
});

test("persists explicit project edits without render-side saves", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("#workspaceButton").click();
  await page.locator("[data-workspace-action='project-settings']").click();
  await page.locator("#projectNameInput").fill("显式保存边界验证");
  await page.locator("#saveProjectButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await page.evaluate(() => window.actCanvasRuntime.flush());
  await page.reload();

  await expect(page.locator("#projectNameLabel")).toHaveText("显式保存边界验证");
  expect(await readActiveProjectName(page)).toBe("显式保存边界验证");
});
