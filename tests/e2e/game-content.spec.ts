import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("creates a history reference game project from the empty game workspace", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator('[data-nav="game"]').click();
  await expect(page.locator("#projectNameLabel")).toHaveText("尚无游戏文案");
  await page.keyboard.press("3");
  await expect(page.locator("body")).toHaveAttribute("data-section", "templates");
  await expect(page.locator(".template-library-page")).toContainText("欧美历史参考");
  await page.locator("[data-template-action='apply-western-history-reference']").click();

  await expect(page.locator("#projectNameLabel")).toHaveText("欧美历史参考样稿");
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

  await page.locator("[data-game-section='world']").click();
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

  await page.locator('[data-nav="game"]').click();
  await expect(page.locator(".game-empty-state")).toBeVisible();
  await page.locator("[data-game-action='create-project']").click();
  await expect(page.locator(".game-page")).toBeVisible();
  await expect(page.locator("#projectScopeLabel")).toHaveText("游戏文案项目 · 共 1 个");

  await page.locator("[data-game-field='project-name']").fill("雾港旧约");
  await page.locator("[data-game-field='project-logline']").fill("玩家在潮汐城市中调查一场被改写的战争。");

  await page.locator("#projectSwitcher").click();
  await page.locator("#newProjectButton").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-game-field='project-name']")).toHaveValue("未命名游戏文案");

  await page.locator("#projectSwitcher").click();
  await page.locator("[data-game-project-id]").filter({ hasText: "雾港旧约" }).click();
  await expect(page.locator("[data-game-field='project-name']")).toHaveValue("雾港旧约");

  await page.locator("#projectSwitcher").click();
  await page.getByRole("button", { name: "删除游戏文案 未命名游戏文案" }).click();
  await expect(page.locator("#deleteProjectModal")).toBeVisible();
  await page.locator("#confirmDeleteProjectButton").click();
  await expect(page.locator("#projectNameLabel")).toHaveText("雾港旧约");
  await page.locator("#projectSwitcher").click();
  await expect(page.locator("[data-game-project-id]")).toHaveCount(1);
  await expect(page.locator("[data-game-project-id]")).toContainText("雾港旧约");
  await page.keyboard.press("Escape");
  await page.keyboard.press("2");
  await expect(page.locator("body")).toHaveAttribute("data-section", "canvas");
  await page.keyboard.press("1");
  await expect(page.locator("body")).toHaveAttribute("data-section", "game");

  await page.locator("[data-game-section='world']").click();
  await page.locator("[data-game-field='world-overview']").fill("雾港由潮汐机关维持秩序。");
  await page.locator("[data-game-field='history-summary']").fill("三十年前的封港战争改变了城市权力结构。");

  await page.locator("[data-game-section='characters']").click();
  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-input='character-role']").fill("调查员");
  await page.locator("[data-game-input='character-goal']").fill("找到战争记录被篡改的证据");
  await page.locator("[data-game-input='character-conflict']").fill("害怕旧案牵连家人");
  await page.locator("[data-game-input='character-arc']").fill("从旁观者变成愿意承担真相的人");
  await page.locator("[data-game-action='add-character']").click();
  await expect(page.locator(".character-list")).toContainText("林潮");

  await page.locator("[data-game-section='story']").click();
  const characterId = await page.locator("[data-game-input='story-character'] option").nth(1).getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("抵达雾港");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("主角在封港前进入城市，发现灯塔失去信号。");
  await page.locator("[data-game-action='add-story-block']").click();
  await expect(page.locator(".story-list")).toContainText("抵达雾港");

  await page.locator("[data-game-section='map']").click();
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
  await page.locator('[data-nav="game"]').click();
  await page.locator("[data-game-section='map']").click();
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
  await page.locator('[data-nav="game"]').click();
  await expect(page.locator("[data-game-field='project-name']")).toHaveValue("雾港旧约");
  await page.locator("[data-game-section='map']").click();
  await expect(page.locator(".map-point-list")).toContainText("旧灯塔");
  expect(errors).toEqual([]);
});
