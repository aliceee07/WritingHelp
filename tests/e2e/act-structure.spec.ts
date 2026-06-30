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
    const currentStep = source.getAttribute("data-node-step");
    const currentSlot = document.querySelector(`[data-branch-drop-step="${currentStep}"]`);
    if (!currentSlot) throw new Error("current drop slot is missing");
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer }));
    currentSlot.dispatchEvent(
      new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer })
    );
    if (currentSlot.classList.contains("active")) {
      throw new Error("no-op branch drop should not show an active slot");
    }
    target.dispatchEvent(
      new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer })
    );
    if (!target.classList.contains("active")) {
      throw new Error("valid branch drop should show an active slot");
    }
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

test("moves a same-column plot card after its target when dropped on the lower half", async ({
  page
}) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await page.locator("#canvasSwitcher").click();
  await page.locator("#newCanvasButton").click();
  await page.locator("#canvasNameInput").fill("Drag regression");
  await page.locator("#canvasSourceInput").selectOption("current");
  await page.locator("#saveCanvasButton").click();
  await expect(page.locator("body")).toHaveAttribute("data-canvas-type", "linear");

  const setup = await page.evaluate(() => {
    for (const column of Array.from(document.querySelectorAll<HTMLElement>(".act-column"))) {
      const ids = Array.from(column.querySelectorAll<HTMLElement>("[data-block-id]"))
        .map((card) => card.dataset.blockId || "")
        .filter(Boolean);
      if (ids.length >= 2) return { act: column.dataset.act || "", ids: ids.slice(0, 2) };
    }
    return { act: "", ids: [] };
  });
  expect(setup.ids).toHaveLength(2);

  await page.evaluate(({ ids }) => {
    const [sourceId, targetId] = ids;
    const source = document.querySelector<HTMLElement>(`[data-block-id="${sourceId}"]`);
    const target = document.querySelector<HTMLElement>(`[data-block-id="${targetId}"]`);
    if (!source || !target) throw new Error("drag source or target is missing");
    const rect = target.getBoundingClientRect();
    const dataTransfer = new DataTransfer();

    source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer }));
    target.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        cancelable: true,
        clientY: rect.top + 2,
        dataTransfer
      })
    );
    if (target.classList.contains("drop-target")) {
      throw new Error("no-op same-column drop should not show a green target");
    }

    target.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        cancelable: true,
        clientY: rect.bottom - 2,
        dataTransfer
      })
    );
    if (!target.classList.contains("drop-target") || !target.classList.contains("drop-after")) {
      throw new Error("lower-half same-column drop should show an after target");
    }
    target.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        clientY: rect.bottom - 2,
        dataTransfer
      })
    );
    source.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer }));
  }, setup);

  const after = await page.evaluate((act) =>
    Array.from(
      document.querySelectorAll<HTMLElement>(`.act-column[data-act="${act}"] [data-block-id]`)
    ).map((card) => card.dataset.blockId)
  , setup.act);
  expect(after.slice(0, 2)).toEqual([setup.ids[1], setup.ids[0]]);
});

test("applies document logline edits and can reopen the collapsed preview", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await page.locator("#canvasSwitcher").click();
  await page.locator("#newCanvasButton").click();
  await page.locator("#canvasNameInput").fill("Document regression");
  await page.locator("#canvasSourceInput").selectOption("current");
  await page.locator("#saveCanvasButton").click();
  await expect(page.locator("body")).toHaveAttribute("data-canvas-type", "linear");

  await page.locator('[data-canvas-mode="document"]').click();
  await expect(page.locator("#docEditorPane")).toBeVisible();
  await page.locator("#docEditor").evaluate((editor: HTMLTextAreaElement) => {
    editor.value = editor.value.replace(/^> .*$/m, "> 自定义文档模式简介");
    editor.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.locator("#docApplyButton").click();
  await expect(page.locator("#docEditor")).toHaveValue(/> 自定义文档模式简介/);

  await page.locator("#canvasFloatToggle").click();
  await expect(page.locator("#canvasFloatWindow")).toBeHidden();
  await expect(page.locator("#canvasFloatOpenButton")).toBeVisible();
  await expect(page.locator("#canvasFloatLauncher")).toBeVisible();
  await page.locator("#canvasFloatOpenButton").click();
  await expect(page.locator("#canvasFloatWindow")).toBeVisible();
});

test("applies branch canvas document edits and persists after reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);
  await expect(page.locator("body")).toHaveAttribute("data-canvas-type", "branch");

  await page.locator('[data-canvas-mode="document"]').click();
  await expect(page.locator("#docEditorPane")).toBeVisible();
  await page.locator("#docEditor").evaluate((editor: HTMLTextAreaElement) => {
    editor.value = editor.value.replace(/^> .*$/m, "> 分支文档模式简介");
    editor.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.locator("#docApplyButton").click();
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await expect(page.locator("#docEditor")).toHaveValue(/> 分支文档模式简介/);

  await page.reload();
  await enterStoryCanvas(page);
  await page.locator('[data-canvas-mode="document"]').click();
  await expect(page.locator("#docEditor")).toHaveValue(/> 分支文档模式简介/);
});

test("delete project handles dirty document before opening delete modal", async ({ page }) => {
  async function openDeleteProjectAction() {
    const menu = page.locator("#workspaceMenu");
    if (await menu.isVisible()) {
      await page.locator("#workspaceButton").click();
    }
    await page.locator("#workspaceButton").click();
    const deleteButton = page.locator("[data-workspace-action='delete-project']");
    await expect(deleteButton).toBeVisible();
    await deleteButton.click();
  }

  await page.goto("/");
  await expect(page.locator("#saveState")).toHaveAttribute("data-status", "saved");
  await enterStoryCanvas(page);

  await page.locator('[data-canvas-mode="document"]').click();
  await expect(page.locator("#docEditorPane")).toBeVisible();
  const editor = page.locator("#docEditor");
  await expect(editor).toHaveValue(/.+/);

  const dirtyLine = "> 删除前脏文档修改";
  const dirtyMarkdown = (await editor.inputValue()).includes("> ")
    ? (await editor.inputValue()).replace(/^> .*$/m, dirtyLine)
    : `${await editor.inputValue()}\n${dirtyLine}\n`;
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
  await openDeleteProjectAction();

  await expect(page.locator("#deleteProjectModal")).toBeHidden();
  await expect(page.locator("#docEditorPane")).toBeVisible();
  await expect(editor).toHaveValue(dirtyMarkdown);
  await expect(page.locator("#projectNameLabel")).toHaveText("玉佩副本");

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
  await openDeleteProjectAction();
  await expect(page.locator("#deleteProjectModal")).toBeVisible();
  await expect(page.locator("#deleteProjectModal")).toContainText("玉佩副本");

  const unexpectedDocDialogs: string[] = [];
  page.on("dialog", (dialog) => {
    if (dialog.message().includes("未应用的修改")) unexpectedDocDialogs.push(dialog.message());
    void dialog.accept();
  });
  await page.locator("#confirmDeleteProjectButton").click();
  expect(unexpectedDocDialogs).toEqual([]);

  await expect(page.locator("body")).toHaveAttribute("data-workspace-mode", "home");
  await expect(page.locator("#canvasStage .hub-home-page")).toBeVisible();
});
