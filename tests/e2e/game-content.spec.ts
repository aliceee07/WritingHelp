import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function ensureGameSpaceExpanded(page: Page) {
  const spaceButton = page.locator('.main-nav [data-hub-space="game"]');
  if (!(await spaceButton.count())) return;
  const expanded = await spaceButton.getAttribute("aria-expanded");
  if (expanded !== "true") {
    await spaceButton.click();
  }
}

async function ensureGameProjectNavExpanded(page: Page) {
  await ensureGameSpaceExpanded(page);
  const gameNode = page.locator('.main-nav [data-nav-toggle^="game:"]').first();
  if (!(await gameNode.count())) return false;
  const expanded = await gameNode.getAttribute("aria-expanded");
  if (expanded !== "true") {
    await gameNode.click();
  }
  return true;
}

async function openGameSection(page: Page, target: string) {
  await ensureGameProjectNavExpanded(page);
  const entry = page
    .locator(`.main-nav .nav-subentry[data-nav-space="game"][data-nav-target="${target}"]`)
    .first();
  await expect(entry).toBeVisible();
  await entry.click();
}

async function openGameWorkbench(page: Page) {
  const gameNode = page.locator('.main-nav [data-nav-toggle^="game:"]');
  if (await gameNode.count()) {
    await openGameSection(page, "base");
  } else {
    await page.locator('.main-nav [data-hub-home="game"]').click();
    await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
    await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();
  }
}

async function injectGameBranchCanvas(
  page: Page,
  blockId: string,
  blockTitle: string
) {
  await page.evaluate(
    async ({ targetBlockId, title }) => {
      const requestResult = <T>(request: IDBRequest<T>) =>
        new Promise<T>((resolve, reject) => {
          request.addEventListener("success", () => resolve(request.result), { once: true });
          request.addEventListener("error", () => reject(request.error), { once: true });
        });
      const transactionComplete = (transaction: IDBTransaction) =>
        new Promise<void>((resolve, reject) => {
          transaction.addEventListener("complete", () => resolve(), { once: true });
          transaction.addEventListener("abort", () => reject(transaction.error), { once: true });
          transaction.addEventListener("error", () => reject(transaction.error), { once: true });
        });
      const openRequest = indexedDB.open("actcanvas", 1);
      const database = await requestResult(openRequest);
      const transaction = database.transaction("workspace", "readwrite");
      const store = transaction.objectStore("workspace");
      const document = await requestResult<any>(store.get("current"));
      const project = document.gameProjects?.[0];
      if (!project) throw new Error("game project missing");
      let block = project.storyBlocks?.find((entry: { id: string }) => entry.id === targetBlockId);
      if (!block) {
        block = {
          id: targetBlockId,
          title,
          summary: "",
          characters: [],
          emotion: 0,
          theory: "未标记",
          notes: ""
        };
        project.storyBlocks.push(block);
      }
    const linear = project.canvases.find((canvas: { type: string }) => canvas.type === "linear");
    const acts = linear?.acts?.length
      ? structuredClone(linear.acts)
      : [{ title: "第一幕", subtitle: "", description: "", color: "#111111", capacity: 4 }];
    const branchCanvas = {
      id: `canvas-branch-e2e-${Date.now()}`,
      name: "分支剧情",
      type: "branch",
      acts,
      nodes: [
        {
          id: `g-node-${Date.now()}`,
          blockId: block.id,
          kind: "story",
          lane: 0,
          step: 0,
          act: 0
        }
      ],
      edges: [],
      actBreaks: [1],
      routeSelections: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    project.canvases.push(branchCanvas);
    project.activeCanvasId = branchCanvas.id;
      store.put(document, "current");
      await transactionComplete(transaction);
      database.close();
    },
    { targetBlockId: blockId, title: blockTitle }
  );
}

test("creates a game project by clicking the empty-state plus", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  const emptyCreateButton = page.locator('#canvasStage .hub-empty-card[data-hub-create="game"]');
  await expect(emptyCreateButton).toBeVisible();
  await emptyCreateButton.locator("span").click();

  await expect(page.locator(".hub-detail-page")).toBeVisible();
  await expect(page.locator(".hub-detail-page h1")).toHaveText("未命名游戏文案");
  await expect(page.locator('.main-nav [data-nav-toggle^="game:"]')).toHaveCount(1);
});

test("creates a history reference game project from the empty game workspace", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="templates"]').click();
  await page.locator('#canvasStage [data-hub-item="templates"]').click();
  await expect(page.locator(".hub-detail-page")).toContainText("欧美历史参考");
  await page.locator("[data-template-action='apply-current']").click();

  await expect(page.locator("body")).toHaveAttribute("data-section", "game");
  await expect(page.locator(".game-map-title strong")).toHaveText("印欧扩散与雅利安语境");
  await expect(page.locator("[data-game-field='active-map'] option")).toHaveCount(6);
  await expect(page.locator("[data-game-field='map-time-slice']")).toHaveValue("约公元前4000-前1000");
  await expect(page.locator(".game-map-marker")).toHaveCount(1);
  await expect(page.locator(".game-map-vector-layer polygon")).toHaveCount(2);
  await expect(page.locator(".game-map-vector-layer polyline")).toHaveCount(0);

  await page.locator("[data-game-field='active-map']").selectOption("hist-ref-map-atlantic-contact");
  await expect(page.locator(".game-map-title strong")).toHaveText("大航海、征服与哥伦布大交换");
  await expect(page.locator("[data-game-field='map-time-slice']")).toHaveValue("1492-1700");
  await expect(page.locator(".game-map-marker")).toHaveCount(5);
  await expect(page.locator(".game-map-vector-layer polygon")).toHaveCount(2);
  await expect(page.locator(".game-map-vector-layer polyline")).toHaveCount(1);
  await expect(page.locator(".game-selected-point")).toContainText("大西洋接触带");
  await page.locator(".game-map-preview [data-game-point-select='hist-ref-point-forced-migration']").click();
  await expect(page.locator(".game-selected-point")).toContainText("大西洋被迫迁徙与奴隶贸易");
  await expect(page.locator(".map-point-list article.selected")).toContainText("大西洋被迫迁徙与奴隶贸易");
  await page.locator(".map-point-list [data-game-point-select='hist-ref-point-mesoamerica']").click();
  await expect(page.locator(".game-selected-point")).toContainText("中美洲：玛雅、阿兹特克/墨西加等城市文明");
  await expect(page.locator(".game-map-marker.selected")).toHaveAttribute("title", /中美洲/);

  await expect(page.locator('.main-nav .nav-subentry[data-nav-space="game"][data-nav-target="world"]')).toHaveCount(0);
  await openGameSection(page, "base");
  await expect(page.locator("[data-game-field='history-summary']")).toHaveValue(/雅利安/);
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
});

test("creates, persists, and exports a usable game content workspace", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await expect(page.locator('#canvasStage .hub-home-header [data-hub-create="game"]')).toBeVisible();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();
  await expect(page.locator(".game-page")).toBeVisible();

  await page.locator("[data-game-field='project-name']").fill("雾港旧约");
  await page.locator("[data-game-field='project-logline']").fill("玩家在潮汐城市中调查一场被改写的战争。");

  await openGameSection(page, "base");
  await page.locator("[data-game-field='world-overview']").fill("雾港由潮汐机关维持秩序。");
  await page.locator("[data-game-field='history-summary']").fill("三十年前的封港战争改变了城市权力结构。");

  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-input='character-role']").fill("调查员");
  await page.locator("[data-game-input='character-goal']").fill("找到战争记录被篡改的证据");
  await page.locator("[data-game-input='character-conflict']").fill("害怕旧案牵连家人");
  await page.locator("[data-game-input='character-arc']").fill("从旁观者变成愿意承担真相的人");
  await page.locator("[data-game-action='add-character']").click();
  await expect(page.locator(".character-list")).toContainText("林潮");

  await openGameSection(page, "story");
  const characterId = await page.locator("[data-game-input='story-character'] option").nth(1).getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("抵达雾港");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("主角在封港前进入城市，发现灯塔失去信号。");
  await page.locator("[data-game-action='add-story-block']").click();
  await expect(page.locator(".story-list")).toContainText("抵达雾港");

  await openGameSection(page, "map");
  await page.locator("[data-game-field='map-name']").fill("雾港群岛");
  await page.locator("[data-game-field='map-time-slice']").fill("旧历 30 年后");
  await page.locator("[data-game-field='map-description']").fill("当前可探索区域围绕旧灯塔展开。");
  const mapCharacterId = await page.locator("[data-game-input='point-character'] option").nth(1).getAttribute("value");
  const blockId = await page.locator("[data-game-input='point-block'] option").nth(1).getAttribute("value");
  if (!mapCharacterId || !blockId) throw new Error("map relation options are missing");
  await page.locator("[data-game-input='point-name']").fill("旧灯塔");
  await page.locator("[data-game-input='point-kind']").selectOption("landmark");
  await page.locator("[data-game-input='point-x']").fill("42");
  await page.locator("[data-game-input='point-y']").fill("31");
  await page.locator("[data-game-input='point-character']").selectOption(mapCharacterId);
  await page.locator("[data-game-input='point-block']").selectOption(blockId);
  await page.locator("[data-game-input='point-description']").fill("战争档案最后一次出现的位置。");
  await page.locator("[data-game-action='add-point']").click();
  await expect(page.locator(".map-point-list")).toContainText("旧灯塔");
  await expect(page.locator(".game-selected-point")).toContainText("旧灯塔");
  await expect(page.locator(".game-map-marker.selected")).toHaveAttribute("title", "旧灯塔");

  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await page.evaluate(async () => {
    const requestResult = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.addEventListener("success", () => resolve(request.result), { once: true });
        request.addEventListener("error", () => reject(request.error), { once: true });
      });
    const transactionComplete = (transaction: IDBTransaction) =>
      new Promise<void>((resolve, reject) => {
        transaction.addEventListener("complete", () => resolve(), { once: true });
        transaction.addEventListener("abort", () => reject(transaction.error), { once: true });
        transaction.addEventListener("error", () => reject(transaction.error), { once: true });
      });
    const openRequest = indexedDB.open("actcanvas", 1);
    const database = await requestResult(openRequest);
    const transaction = database.transaction("workspace", "readwrite");
    const store = transaction.objectStore("workspace");
    const document = await requestResult<any>(store.get("current"));
    const map = document.gameProjects[0].game.world.maps[0];
    map.vectorDrawing = {
      width: 100,
      height: 100,
      shapes: [
        {
          id: "shape-old-continent",
          kind: "polygon",
          color: "#4e83c7",
          fill: "#b8c4a2",
          points: [
            { x: 18, y: 24 },
            { x: 54, y: 18 },
            { x: 66, y: 58 },
            { x: 30, y: 74 }
          ]
        },
        {
          id: "shape-crossing",
          kind: "path",
          color: "#c39a38",
          points: [
            { x: 62, y: 46 },
            { x: 48, y: 50 },
            { x: 34, y: 54 },
            { x: 18, y: 58 }
          ]
        }
      ]
    };
    store.put(document, "current");
    await transactionComplete(transaction);
    database.close();
  });

  await page.reload();
  await openGameWorkbench(page);
  await openGameSection(page, "map");
  await expect(page.locator(".game-map-vector-layer polygon")).toHaveCount(1);
  await expect(page.locator(".game-map-vector-layer polyline")).toHaveCount(1);

  const jsonDownloadPromise = page.waitForEvent("download");
  await page.locator("[data-game-action='export-json']").click();
  const jsonDownload = await jsonDownloadPromise;
  expect(jsonDownload.suggestedFilename()).toBe("雾港旧约-游戏文案.json");
  const jsonPath = await jsonDownload.path();
  expect(jsonPath).not.toBeNull();
  const exportData = JSON.parse(await readFile(jsonPath as string, "utf8"));
  expect(exportData.target).toBe("ai-markdown-review");
  expect(exportData.project.name).toBe("雾港旧约");
  expect(exportData.world.overview).toContain("潮汐机关");
  expect(exportData.characters[0].name).toBe("林潮");
  expect(exportData.storyBlocks[0].title).toBe("抵达雾港");
  expect(exportData.world.maps[0].points[0]).toMatchObject({
    name: "旧灯塔",
    coordinates: { x: 0.42, y: 0.31 }
  });
  expect(exportData.world.maps[0].timeSlice).toBe("旧历 30 年后");
  expect(JSON.stringify(exportData)).not.toContain("vectorDrawing");

  const markdownDownloadPromise = page.waitForEvent("download");
  await page.locator("[data-game-action='export-md']").click();
  const markdownDownload = await markdownDownloadPromise;
  expect(markdownDownload.suggestedFilename()).toBe("雾港旧约-游戏文案评审稿.md");
  const markdownPath = await markdownDownload.path();
  expect(markdownPath).not.toBeNull();
  const markdown = await readFile(markdownPath as string, "utf8");
  expect(markdown).toContain("# 雾港旧约");
  expect(markdown).toContain("## 世界地图");
  expect(markdown).toContain("- 时间切片：旧历 30 年后");
  expect(markdown).toContain("旧灯塔");
  expect(markdown).toContain("抵达雾港");

  await page.reload();
  await openGameWorkbench(page);
  await expect(page.locator("[data-game-field='project-name']")).toHaveValue("雾港旧约");
  await openGameSection(page, "map");
  await expect(page.locator(".map-point-list")).toContainText("旧灯塔");
  expect(errors).toEqual([]);
});

test("game characters document mode applies edits and persists after reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();

  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-input='character-role']").fill("调查员");
  await page.locator("[data-game-action='add-character']").click();
  await expect(page.locator(".character-list")).toContainText("林潮");
  const characterId = await page.locator("[data-delete-game-character]").first().getAttribute("data-delete-game-character");
  if (!characterId) throw new Error("created game character id is missing");

  await page.locator(".game-characters-doc-capable [data-section-mode='document']").click();
  await expect(page.locator("#sectionDocPane")).toBeVisible();
  const editor = page.locator("#sectionDocEditor");
  await expect(editor).toHaveValue(/林潮/);

  const updatedMarkdown = `# 角色

## 林潮 <!--char:${characterId}-->
定位: 首席调查员
外在目标: 找到战争记录被篡改的证据
内在冲突: 害怕旧案牵连家人
人物弧光: 从旁观者变成愿意承担真相的人

## 雾港向导
定位: 本地引路人
外在目标: 带主角穿过封锁区
内在冲突: 不信任外来者
人物弧光: 从戒备到协作
`;
  await editor.fill(updatedMarkdown);
  await page.locator("#sectionDocApplyButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator(".game-characters-doc-capable [data-section-mode='visual']").click();
  await expect(page.locator(".character-list")).toContainText("首席调查员");
  await expect(page.locator(".character-list")).toContainText("雾港向导");

  await page.reload();
  await openGameWorkbench(page);
  await openGameSection(page, "characters");
  await expect(page.locator(".character-list")).toContainText("首席调查员");
  await expect(page.locator(".character-list")).toContainText("雾港向导");
});

test("game story linear canvas document mode applies edits and persists after reload", async ({
  page
}) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();

  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-action='add-character']").click();

  await openGameSection(page, "story");
  const characterId = await page.locator("[data-game-input='story-character'] option").nth(1).getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("抵达雾港");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("主角在封港前进入城市。");
  await page.locator("[data-game-action='add-story-block']").click();
  await expect(page.locator(".story-list")).toContainText("抵达雾港");

  const blockId = await page
    .locator("[data-delete-game-story-block]")
    .first()
    .getAttribute("data-delete-game-story-block");
  if (!blockId) throw new Error("created game story block id is missing");

  await page.locator(".game-story-doc-capable [data-section-mode='document']").click();
  await expect(page.locator("#sectionDocPane")).toBeVisible();
  const editor = page.locator("#sectionDocEditor");
  await expect(editor).toHaveValue(/抵达雾港/);

  const updatedMarkdown = `# 雾港旧约
> 玩家在潮汐城市中调查被改写的战争。

## ACT 01 · 序章 <!--act:0-->
副标题: 入港
本幕职责: 建立世界

### 改写后的抵达 <!--block:${blockId}-->

主角在封港前进入城市，发现灯塔异常。

结构节拍: 开场画面
出场角色: 林潮
情绪: 2
`;
  await editor.fill(updatedMarkdown);
  await page.locator("#sectionDocApplyButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator(".game-story-doc-capable [data-section-mode='visual']").click();
  await expect(page.locator(".story-list")).toContainText("改写后的抵达");

  await page.reload();
  await openGameWorkbench(page);
  await openGameSection(page, "story");
  await expect(page.locator(".story-list")).toContainText("改写后的抵达");
});

test("game story branch canvas document mode applies edits and persists after reload", async ({
  page
}) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();

  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-action='add-character']").click();

  await openGameSection(page, "story");
  const characterId = await page.locator("[data-game-input='story-character'] option").nth(1).getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("分支起点");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("进入分支画板前的剧情。");
  await page.locator("[data-game-action='add-story-block']").click();
  await expect(page.locator(".story-list")).toContainText("分支起点");
  const blockId = await page
    .locator("[data-delete-game-story-block]")
    .first()
    .getAttribute("data-delete-game-story-block");
  if (!blockId) throw new Error("created game story block id is missing");

  await injectGameBranchCanvas(page, blockId, "分支起点");
  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await openGameWorkbench(page);
  await openGameSection(page, "story");
  await expect(page.locator(".game-story-doc-capable [data-section-mode='document']")).toBeVisible();

  await page.locator(".game-story-doc-capable [data-section-mode='document']").click();
  await expect(page.locator("#sectionDocPane")).toBeVisible();
  const editor = page.locator("#sectionDocEditor");
  await expect(editor).toHaveValue(/分支起点/);
  await editor.evaluate((node: HTMLTextAreaElement) => {
    node.value = node.value.replace(/#### 分支起点/, "#### 分支文档改名");
    node.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.locator("#sectionDocApplyButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await page.evaluate(() => window.actCanvasRuntime.flush());

  await page.locator(".game-story-doc-capable [data-section-mode='visual']").click();
  await expect(page.locator(".story-list")).toContainText("分支文档改名");

  await page.reload();
  await openGameWorkbench(page);
  await openGameSection(page, "story");
  await expect(page.locator(".story-list")).toContainText("分支文档改名");
});

test("game document panes fit a narrow viewport without page-level horizontal overflow", async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();
  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("窄屏人物");
  await page.locator("[data-game-action='add-character']").click();
  await page.locator(".game-characters-doc-capable [data-section-mode='document']").click();
  await expect(page.locator("#sectionDocPane")).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("hub home respects dirty document protection in game story document mode", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();

  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-action='add-character']").click();

  await openGameSection(page, "story");
  const characterId = await page
    .locator("[data-game-input='story-character'] option")
    .nth(1)
    .getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("抵达雾港");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("主角在封港前进入城市。");
  await page.locator("[data-game-action='add-story-block']").click();
  await expect(page.locator(".story-list")).toContainText("抵达雾港");

  await page.locator(".game-story-doc-capable [data-section-mode='document']").click();
  await expect(page.locator("#sectionDocPane")).toBeVisible();
  const editor = page.locator("#sectionDocEditor");
  await expect(editor).toHaveValue(/抵达雾港/);

  const dirtyLine = "> 脏文档模式未应用修改";
  const original = await editor.inputValue();
  const dirtyMarkdown = original.includes("> ")
    ? original.replace(/^> .*$/m, dirtyLine)
    : original.replace(/^(# .+\n)/, `$1${dirtyLine}\n`);
  await editor.fill(dirtyMarkdown);
  await editor.evaluate((node: HTMLTextAreaElement) => {
    node.dispatchEvent(new Event("input", { bubbles: true }));
  });

  let cancelStep = 0;
  const cancelHandler = async (dialog: { message: () => string; dismiss: () => Promise<void> }) => {
    if (cancelStep === 0) {
      expect(dialog.message()).toContain("未应用的修改");
      await dialog.dismiss();
      cancelStep += 1;
      return;
    }
    expect(dialog.message()).toContain("放弃未应用的修改");
    await dialog.dismiss();
    page.off("dialog", cancelHandler);
  };
  page.on("dialog", cancelHandler);
  await page.locator('.main-nav [data-hub-home="game"]').click();

  await expect(page.locator("body")).toHaveAttribute("data-workspace-mode", "workbench");
  await expect(page.locator("#sectionDocPane")).toBeVisible();
  await expect(editor).toHaveValue(dirtyMarkdown);

  let discardStep = 0;
  const discardHandler = async (dialog: {
    message: () => string;
    dismiss: () => Promise<void>;
    accept: () => Promise<void>;
  }) => {
    if (discardStep === 0) {
      expect(dialog.message()).toContain("未应用的修改");
      await dialog.dismiss();
      discardStep += 1;
      return;
    }
    expect(dialog.message()).toContain("放弃未应用的修改");
    await dialog.accept();
    page.off("dialog", discardHandler);
  };
  page.on("dialog", discardHandler);
  await page.locator('.main-nav [data-hub-home="game"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-workspace-mode", "home");
  await expect(page.locator("#canvasStage .hub-home-page")).toBeVisible();
});

test("hub home applies dirty document before entering overview when confirmed", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('.main-nav [data-hub-home="game"]').click();
  await page.locator('#canvasStage .hub-home-header [data-hub-create="game"]').click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();

  await openGameSection(page, "characters");
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-action='add-character']").click();

  await openGameSection(page, "story");
  const characterId = await page
    .locator("[data-game-input='story-character'] option")
    .nth(1)
    .getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("抵达雾港");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("主角在封港前进入城市。");
  await page.locator("[data-game-action='add-story-block']").click();

  await page.locator(".game-story-doc-capable [data-section-mode='document']").click();
  const editor = page.locator("#sectionDocEditor");
  await expect(editor).toHaveValue(/抵达雾港/);

  const appliedTitle = "通过总览应用修改";
  const dirtyMarkdown = (await editor.inputValue()).replace("抵达雾港", appliedTitle);
  await editor.fill(dirtyMarkdown);
  await editor.evaluate((node: HTMLTextAreaElement) => {
    node.dispatchEvent(new Event("input", { bubbles: true }));
  });

  page.once("dialog", async (dialog) => {
    expect(dialog.message()).toContain("未应用的修改");
    await dialog.accept();
  });
  await page.locator('.main-nav [data-hub-home="game"]').click();

  await expect(page.locator("body")).toHaveAttribute("data-workspace-mode", "home");
  await expect(page.locator("#canvasStage .hub-home-page")).toBeVisible();

  await page.locator('#canvasStage [data-hub-item]').first().click();
  await page.locator('#canvasStage [data-hub-action="enter-workbench"]').click();
  await openGameSection(page, "story");
  await page.locator(".game-story-doc-capable [data-section-mode='visual']").click();
  await expect(page.locator(".story-list")).toContainText(appliedTitle);
  await page.locator(".game-story-doc-capable [data-section-mode='document']").click();
  await expect(editor).toHaveValue(new RegExp(appliedTitle));
});
