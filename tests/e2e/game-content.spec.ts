import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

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

  await page.locator("[data-game-field='project-name']").fill("雾港旧约");
  await page.locator("[data-game-field='project-logline']").fill("玩家在潮汐城市中调查一场被改写的战争。");
  await page.locator("[data-game-field='world-overview']").fill("雾港由潮汐机关维持秩序。");
  await page.locator("[data-game-field='history-summary']").fill("三十年前的封港战争改变了城市权力结构。");

  await page.locator("[data-game-input='character-name']").fill("林潮");
  await page.locator("[data-game-input='character-role']").fill("调查员");
  await page.locator("[data-game-input='character-goal']").fill("找到战争记录被篡改的证据");
  await page.locator("[data-game-input='character-conflict']").fill("害怕旧案牵连家人");
  await page.locator("[data-game-input='character-arc']").fill("从旁观者变成愿意承担真相的人");
  await page.locator("[data-game-action='add-character']").click();
  await expect(page.locator(".character-list")).toContainText("林潮");

  const characterId = await page.locator("[data-game-input='story-character'] option").nth(1).getAttribute("value");
  if (!characterId) throw new Error("created game character option is missing");
  await page.locator("[data-game-input='story-title']").fill("抵达雾港");
  await page.locator("[data-game-input='story-character']").selectOption(characterId);
  await page.locator("[data-game-input='story-summary']").fill("主角在封港前进入城市，发现灯塔失去信号。");
  await page.locator("[data-game-action='add-story-block']").click();
  await expect(page.locator(".story-list")).toContainText("抵达雾港");

  await page.locator("[data-game-field='map-name']").fill("雾港群岛");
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

  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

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
  expect(markdown).toContain("旧灯塔");
  expect(markdown).toContain("抵达雾港");

  await page.reload();
  await page.locator('[data-nav="game"]').click();
  await expect(page.locator("[data-game-field='project-name']")).toHaveValue("雾港旧约");
  await expect(page.locator(".map-point-list")).toContainText("旧灯塔");
  expect(errors).toEqual([]);
});
