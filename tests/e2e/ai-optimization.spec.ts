import { expect, test, type Page } from "@playwright/test";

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

function buildOptimizationResult(requestBody: {
  messages?: Array<{ content?: string }>;
}) {
  const userPrompt = requestBody.messages?.[1]?.content || "";
  const marker = "输入数据：\n";
  const input = JSON.parse(userPrompt.slice(userPrompt.indexOf(marker) + marker.length));
  const characters = input.characters.map(
    (character: {
      id: string;
      name: string;
      role: string;
      goal: string;
      conflict: string;
      arc: string;
    }) => ({
      key: `character-${character.id}`,
      name: character.name,
      role: character.role,
      goal: character.goal,
      conflict: character.conflict,
      arc: character.arc,
      sourceCharacterId: character.id
    })
  );
  const characterKeyById = new Map(
    input.characters.map((character: { id: string }) => [
      character.id,
      `character-${character.id}`
    ])
  );
  return {
    version: 1,
    characters,
    items: input.items.map(
      (item: {
        id: string;
        title: string;
        summary: string;
        characterIds: string[];
        emotion: number;
        emotionLabel: string;
        theory: string;
        notes: string;
        actIndex: number;
      }) => ({
        sourceItemId: item.id,
        beats: [
          {
            key: `beat-${item.id}`,
            title: `AI ${item.title}`,
            summary: item.summary || "保留原剧情信息。",
            characterKeys: item.characterIds
              .map((id) => characterKeyById.get(id))
              .filter(Boolean),
            emotion: Math.max(-5, Math.min(5, Math.round(item.emotion || 0))),
            emotionLabel: item.emotionLabel || "",
            theory: item.theory || "未标记",
            notes: item.notes || "保持原节点信息。",
            actIndex: item.actIndex
          }
        ]
      })
    )
  };
}

test("creates an independent AI branch canvas from the selected source", async ({ page }) => {
  await page.route("**/api/ai/siliconflow", async (route) => {
    const requestBody = route.request().postDataJSON();
    if (requestBody.action === "models") {
      await route.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" });
      return;
    }

    const result = buildOptimizationResult(requestBody);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        content: JSON.stringify(result),
        usage: { total_tokens: 321 },
        traceId: "test-trace"
      })
    });
  });

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  const originalNodeCount = await page.locator("[data-branch-node]").count();

  await openStorySection(page, "ai");
  await expect(page.locator(".ai-page")).toBeVisible();
  await expect(page.locator("#aiSourceCanvas")).toHaveValue("canvas-jade-branch");
  await expect(page.locator("#aiScope")).toHaveValue("branch-full");
  await page.locator("#aiApiKey").fill("test-key");
  await page.locator("#runAiOptimizationButton").click();

  await expect(page.locator("#aiTaskModalTitle")).toHaveText("AI 优化已完成");
  await page.locator("#closeAiTaskButton").click();
  await expect(page.locator("#canvasNameLabel")).toHaveText("AI优化画布");
  await expect(page.locator("#canvasTypeLabel")).toHaveText("分支画布");
  await expect(page.locator("[data-branch-node]")).toHaveCount(originalNodeCount);
  await expect(page.locator("[data-branch-node]").first()).toContainText("AI ");
  await expect(page.locator(".branch-node.ai-generated-card")).toHaveCount(originalNodeCount);
  await expect(page.locator(".branch-node .ai-generated-badge").first()).toHaveText("AI生成");

  await openStorySection(page, "blocks");
  await expect(page.locator(".block-library-card.ai-generated-card").first()).toBeVisible();
  await expect(page.locator('[data-library-block="jade-opening"]')).not.toHaveClass(
    /ai-generated-card/
  );

  await openStorySection(page, "characters");
  await expect(page.locator(".character-card.ai-generated-character").first()).toBeVisible();
  await expect(page.locator(".character-card.ai-generated-character .ai-generated-badge").first()).toHaveText(
    "AI生成"
  );
  await expect(page.locator('[data-character-id="player"]')).not.toHaveClass(
    /ai-generated-card/
  );

  await page.locator("#canvasSwitcher").click();
  await expect(page.locator("[data-canvas-id]")).toHaveCount(2);
  await expect(page.locator("#canvasList")).toContainText("玉门余烬");
  await expect(page.locator("#canvasList")).toContainText("AI优化画布");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
});

test("shows connection progress and the received service reply", async ({ page }) => {
  await page.route("**/api/ai/siliconflow", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        modelCount: 42,
        traceId: "connection-trace"
      })
    });
  });

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await openStorySection(page, "ai");
  await page.locator("#aiApiKey").fill("test-key");
  await page.locator("#testAiConnectionButton").click();

  await expect(page.locator("#aiConnectionModal")).toBeVisible();
  await expect(page.locator("#aiConnectionModalTitle")).toHaveText("正在测试模型连接");
  await expect(page.locator("#aiConnectionReply")).toHaveText("等待中");
  await expect(page.locator("#closeAiConnectionModalButton")).toBeDisabled();

  await expect(page.locator("#aiConnectionModalTitle")).toHaveText("模型连接成功");
  await expect(page.locator("#aiConnectionReply")).toHaveText("已收到");
  await expect(page.locator("#aiConnectionModelCount")).toHaveText("42");
  await expect(page.locator("#aiConnectionTrace")).toHaveText("connection-trace");
  await expect(page.locator("#closeAiConnectionModalButton")).toBeEnabled();
  await page.locator("#closeAiConnectionModalButton").click();
  await expect(page.locator("#aiConnectionModal")).toBeHidden();
});

test("shows actionable diagnostics when a long AI request fails", async ({ page }) => {
  await page.route("**/api/ai/siliconflow", async (route) => {
    await route.fulfill({
      status: 504,
      contentType: "application/json",
      body: JSON.stringify({
        error: "等待模型开始回复超时。代理已支持 15 分钟长任务，请重新启动服务后再试",
        errorCode: "UND_ERR_HEADERS_TIMEOUT",
        requestId: "11111111-2222-4333-8444-555555555555"
      })
    });
  });

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await openStorySection(page, "ai");
  await page.locator("#aiApiKey").fill("test-key");
  await page.locator("#runAiOptimizationButton").click();

  await expect(page.locator("#aiTaskModalTitle")).toHaveText("AI 优化未完成");
  await expect(page.locator("#aiTaskStatusTitle")).toHaveText("任务执行失败");
  await expect(page.locator("#aiTaskStatusMessage")).toContainText("等待模型开始回复超时");
  await expect(page.locator("#aiTaskStatusMessage")).toContainText("UND_ERR_HEADERS_TIMEOUT");
  await expect(page.locator("#aiTaskStatusMessage")).toContainText(
    "11111111-2222-4333-8444-555555555555"
  );
  await expect(page.locator("#aiTaskStatusMessage")).not.toContainText("fetch failed");
});

test("minimizes a running AI task, allows editing, and locks conflicting actions", async ({
  page
}) => {
  let releaseRequest: (() => void) | undefined;
  const requestGate = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });
  await page.route("**/api/ai/siliconflow", async (route) => {
    const requestBody = route.request().postDataJSON();
    await requestGate;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        content: JSON.stringify(buildOptimizationResult(requestBody)),
        usage: { total_tokens: 456 },
        traceId: "background-task"
      })
    });
  });

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await openStorySection(page, "ai");
  await page.locator("#aiApiKey").fill("test-key");
  await page.locator("#runAiOptimizationButton").click();

  await expect(page.locator("#aiTaskModal")).toBeVisible();
  await expect(page.locator("#aiTaskStatusTitle")).toContainText("模型正在");
  await expect(page.locator("#aiTaskModal")).toContainText("可以最小化此窗口并继续编辑");
  await page.locator("#minimizeAiTaskFooterButton").click();
  await expect(page.locator("#aiTaskModal")).toBeHidden();
  await expect(page.locator("#aiTaskDock")).toBeVisible();

  await openStorySection(page, "characters");
  await page.locator("[data-edit-character]").first().click();
  await page.locator("#characterRoleInput").fill("后台任务期间可编辑");
  await page.locator("#saveCharacterButton").click();
  await expect(page.locator(".character-card").first()).toContainText("后台任务期间可编辑");

  await openStorySection(page, "ai");
  await page.locator("#runAiOptimizationButton").click({ force: true });
  await expect(page.locator("#toast")).toHaveText(
    "AI操作中已经锁定，待上一个任务完成后才可以点击"
  );
  await openStorySection(page, "characters");

  releaseRequest?.();
  await expect(page.locator("#aiTaskDock")).toHaveClass(/success/);
  await expect(page.locator("body")).toHaveAttribute("data-section", "characters");
  await page.locator("#aiTaskDock").click();
  await expect(page.locator("#aiTaskModalTitle")).toHaveText("AI 优化已完成");
  await page.locator("#viewAiTaskResultButton").click();
  await expect(page.locator("#canvasNameLabel")).toHaveText("AI优化画布");
});
