import { chromium } from "@playwright/test";
import path from "node:path";

const profilePath = process.env.ACTCANVAS_EDGE_PROFILE_COPY;
if (!profilePath) {
  throw new Error("ACTCANVAS_EDGE_PROFILE_COPY is required");
}

const resultScreenshot = path.resolve("test-results", "real-ai-generation.png");
const context = await chromium.launchPersistentContext(profilePath, {
  channel: "msedge",
  headless: true,
  viewport: { width: 1440, height: 1000 }
});
const page = context.pages()[0] || (await context.newPage());
const startedAt = Date.now();
const browserErrors = [];

try {
  page.on("pageerror", (error) => {
    browserErrors.push(error.message);
  });
  page.on("request", (request) => {
    if (!request.url().endsWith("/api/ai/siliconflow") || request.method() !== "POST") return;
    const body = request.postDataJSON();
    if (body.action !== "chat") return;
    console.log(
      "REQUEST",
      JSON.stringify({
        model: body.model,
        messageCharacters: Array.isArray(body.messages)
          ? body.messages.reduce(
              (total, message) => total + String(message?.content || "").length,
              0
            )
          : 0,
        maxTokens: body.maxTokens,
        enableThinking: body.enableThinking
      })
    );
  });
  await page.goto("http://127.0.0.1:4173/", {
    waitUntil: "domcontentloaded",
    timeout: 30_000
  });
  await page.locator("#saveState").waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForFunction(
    () => document.querySelector("#saveState")?.getAttribute("data-status") === "saved",
    undefined,
    { timeout: 30_000 }
  );

  const configSummary = await page.evaluate(() => {
    const raw = localStorage.getItem("actcanvas.ai.config.v1");
    const config = raw ? JSON.parse(raw) : {};
    let endpointHost = "";
    try {
      endpointHost = new URL(config.endpoint || "").host;
    } catch {
      endpointHost = "invalid";
    }
    return {
      hasApiKey: typeof config.apiKey === "string" && config.apiKey.trim().length > 0,
      endpointHost,
      model: config.model || "",
      promptLength: typeof config.prompt === "string" ? config.prompt.length : 0
    };
  });
  console.log("CONFIG", JSON.stringify(configSummary));
  if (!configSummary.hasApiKey) {
    throw new Error("Copied browser profile does not contain an AI API key");
  }

  // 进入 AI 区：在常驻导航树里展开戏剧作品节点，再点「AI 剧本优化」功能区叶子。
  await page.locator('.main-nav [data-nav-toggle^="story:"]').first().click();
  await page
    .locator('.main-nav .nav-subentry[data-nav-space="story"][data-nav-target="ai"]')
    .first()
    .click();
  await page.locator("#aiSourceCanvas").waitFor({ state: "visible" });

  const sourceOptions = await page.locator("#aiSourceCanvas option").evaluateAll((options) =>
    options.map((option) => ({
      value: option.value,
      text: option.textContent?.trim() || ""
    }))
  );
  const source =
    sourceOptions.find((option) => option.value === "canvas-jade-branch") ||
    sourceOptions.find((option) => /玉佩|玉门余烬/.test(option.text));
  if (!source) {
    throw new Error(`Jade branch canvas was not found: ${JSON.stringify(sourceOptions)}`);
  }

  await page.locator("#aiSourceCanvas").selectOption(source.value);
  await page.locator("#aiScope").selectOption("branch-full");

  const sourceName = await page.locator("#aiSourceCanvas option:checked").textContent();
  const sourceItemCount = await page
    .locator(".ai-source-stats strong")
    .first()
    .textContent()
    .catch(() => "");
  console.log(
    "SOURCE",
    JSON.stringify({
      canvasId: source.value,
      canvasName: sourceName?.trim(),
      scope: "branch-full",
      itemCount: sourceItemCount?.trim()
    })
  );

  await page.locator("#runAiOptimizationButton").click();
  await page.locator("#aiTaskModal").waitFor({ state: "visible", timeout: 10_000 });
  console.log("TASK", "started");

  try {
    await page.waitForFunction(
      () => {
        const title = document.querySelector("#aiTaskModalTitle")?.textContent || "";
        return title === "AI 优化已完成" || title === "AI 优化未完成";
      },
      undefined,
      { timeout: 16 * 60 * 1000 }
    );
  } catch (error) {
    const pendingState = {
      title: (await page.locator("#aiTaskModalTitle").textContent())?.trim() || "",
      status: (await page.locator("#aiTaskStatusTitle").textContent())?.trim() || "",
      message: (await page.locator("#aiTaskStatusMessage").textContent())?.trim() || "",
      elapsedSeconds: Math.round((Date.now() - startedAt) / 1000)
    };
    console.log("PENDING", JSON.stringify(pendingState));
    await page.screenshot({ path: resultScreenshot, fullPage: true });
    throw error;
  }

  const taskResult = {
    title: (await page.locator("#aiTaskModalTitle").textContent())?.trim() || "",
    status: (await page.locator("#aiTaskStatusTitle").textContent())?.trim() || "",
    message: (await page.locator("#aiTaskStatusMessage").textContent())?.trim() || "",
    elapsedSeconds: Math.round((Date.now() - startedAt) / 1000)
  };
  console.log("RESULT", JSON.stringify(taskResult));
  if (taskResult.title !== "AI 优化已完成") {
    await page.screenshot({ path: resultScreenshot, fullPage: true });
    throw new Error(`${taskResult.status}: ${taskResult.message}`);
  }

  await page.locator("#viewAiTaskResultButton").click();
  await page.locator("#canvasNameLabel").waitFor({ state: "visible" });
  await page.waitForFunction(
    () => document.querySelector("#saveState")?.getAttribute("data-status") === "saved",
    undefined,
    { timeout: 30_000 }
  );
  const generated = {
    canvasName: (await page.locator("#canvasNameLabel").textContent())?.trim() || "",
    canvasType: (await page.locator("#canvasTypeLabel").textContent())?.trim() || "",
    nodeCount: await page.locator("[data-branch-node]").count()
  };

  await page.locator("#canvasSwitcher").click();
  const canvasListText = (await page.locator("#canvasList").textContent()) || "";
  generated.sourceStillPresent = /玉佩|玉门余烬/.test(canvasListText);
  generated.aiCanvasPresent = canvasListText.includes("AI优化画布");
  generated.saved =
    (await page.locator("#saveState").getAttribute("data-status")) === "saved";
  console.log("GENERATED", JSON.stringify(generated));

  if (
    !/^AI优化画布(?: \d+)?$/.test(generated.canvasName) ||
    generated.canvasType !== "分支画布" ||
    generated.nodeCount < 1 ||
    !generated.sourceStillPresent ||
    !generated.aiCanvasPresent ||
    !generated.saved
  ) {
    throw new Error(`Generated canvas validation failed: ${JSON.stringify(generated)}`);
  }

  await page.screenshot({ path: resultScreenshot, fullPage: true });
  console.log("SCREENSHOT", resultScreenshot);
} catch (error) {
  const pageState = await page
    .evaluate(() => ({
      section: document.body.dataset.section || "",
      title: document.title,
      recoveryVisible:
        document.querySelector("#recoveryOverlay")?.getAttribute("aria-hidden") === "false",
      toast: document.querySelector("#toast")?.textContent?.trim() || ""
    }))
    .catch(() => ({}));
  console.log("PAGE_STATE", JSON.stringify(pageState));
  console.log("BROWSER_ERRORS", JSON.stringify(browserErrors));
  await page.screenshot({ path: resultScreenshot, fullPage: true }).catch(() => {});
  throw error;
} finally {
  await context.close();
}
