import { expect, test, type Page } from "@playwright/test";

async function enterStoryCanvas(page: Page) {
  await page.locator('.main-nav [data-nav-toggle^="story:"]').first().click();
  await page
    .locator('.main-nav .nav-subentry[data-nav-space="story"][data-nav-target="canvas"]')
    .first()
    .click();
}

test("supports editing, adding, and deleting acts after a branch canvas is created", async ({
  page
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  const originalNodeCount = await page.locator("[data-branch-node]").count();

  await page.locator("#structureButton").click();
  await expect(page.locator("#structureModal")).toBeVisible();
  await expect(page.locator(".structure-act-row")).toHaveCount(5);

  await page.locator("#appendActButton").click();
  await expect(page.locator(".structure-act-row")).toHaveCount(6);
  await expect(page.locator("#actCount")).toHaveValue("6");

  await page.locator('[data-edit-structure-act="5"]').click();
  await expect(page.locator("#actModal")).toBeVisible();
  await page.locator("#actTitleInput").fill("补叙");
  await page.locator("#saveActButton").click();

  await page.locator("#structureButton").click();
  await expect(page.locator("#structureActList")).toContainText("第六幕 · 补叙");

  page.once("dialog", async (dialog) => {
    expect(dialog.message()).toContain("会并入第一幕");
    await dialog.accept();
  });
  await page.locator('[data-delete-structure-act="0"]').click();

  await expect(page.locator(".structure-act-row")).toHaveCount(5);
  await expect(page.locator("#actCount")).toHaveValue("5");
  await expect(page.locator("[data-branch-node]")).toHaveCount(originalNodeCount);
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.locator("[data-close-modal]").first().click();
  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.locator("#structureButton").click();
  await expect(page.locator(".structure-act-row")).toHaveCount(5);
  await expect(page.locator("#structureActList")).toContainText("第五幕 · 补叙");
  expect(errors).toEqual([]);
});

test("shows editable act dividers and reassigns nodes when a divider moves", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await expect(page.locator(".branch-act-divider")).toHaveCount(5);
  await expect(page.locator(".branch-act-card")).toHaveCount(5);
  await expect(page.locator('[data-branch-act-divider="1"]')).toContainText("节点列 3-5");
  await expect(page.locator('[data-branch-act-divider="1"]')).toContainText("这一幕的职责");
  await expect(page.locator('[data-branch-act-divider="1"] .branch-act-card p')).not.toBeEmpty();

  const handle = page.locator('[data-branch-act-divider="1"] [data-drag-act-divider]');
  const box = await handle.boundingBox();
  if (!box) throw new Error("act divider handle is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 310, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();

  await expect(page.locator('[data-branch-act-divider="1"]')).toContainText("节点列 4-5");
  await expect(page.locator('[data-branch-node="node-jade-empty-case"]')).toContainText("第一幕");

  await page.locator('[data-branch-act-divider="1"] [data-edit-act="1"]').click();
  await page.locator("#actTitleInput").fill("重新对抗");
  await page.locator("#saveActButton").click();
  await expect(page.locator('[data-branch-act-divider="1"]')).toContainText("重新对抗");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await expect(page.locator('[data-branch-act-divider="1"]')).toContainText("节点列 4-5");
  await expect(page.locator('[data-branch-act-divider="1"]')).toContainText("重新对抗");
});

test("inserts a dragged branch node and shifts later nodes", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await page.locator("#addBranchNodeButton").click();
  await page.locator("#branchNodeTitleInput").fill("独立拖拽节点");
  await page.locator("#branchPredecessorInput").selectOption("");
  await page.locator("#saveBranchNodeButton").click();

  const newNode = page.locator("[data-branch-node]").filter({ hasText: "独立拖拽节点" });
  await expect(newNode).toHaveCount(1);
  const nodeId = await newNode.getAttribute("data-branch-node");
  if (!nodeId) throw new Error("new branch node id is missing");

  await page.evaluate(({ nodeId }) => {
    const source = document.querySelector(`[data-branch-node="${nodeId}"]`);
    const target = document.querySelector('[data-branch-drop-step="1"]');
    if (!source || !target) throw new Error("drag source or target is missing");
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer }));
    target.dispatchEvent(
      new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer })
    );
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
    source.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer }));
  }, { nodeId });

  await expect(page.locator(`[data-branch-node="${nodeId}"]`)).toHaveAttribute("data-node-step", "1");
  await expect(page.locator('[data-branch-node="node-jade-commission"]')).toHaveAttribute(
    "data-node-step",
    "2"
  );
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");

  await page.reload();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await expect(page.locator(`[data-branch-node="${nodeId}"]`)).toHaveAttribute("data-node-step", "1");
  await expect(page.locator('[data-branch-node="node-jade-commission"]')).toHaveAttribute(
    "data-node-step",
    "2"
  );
});
