/**
 * @vitest-environment node
 */
import { describe, expect, test, vi } from "vitest";
import type { VaultRuntimeState } from "../../src/bootstrap/workspace-session";
import {
  applyVaultUiModel,
  deriveConflictBannerModel,
  deriveVaultUiModel,
  openVaultConflictModal,
  openVaultExportWarningModal,
  renderVaultBlockedSaveIndicator,
  type VaultUiElements
} from "../../src/ui/vault/vault-ui-view";

function baseVaultState(
  overrides: Partial<VaultRuntimeState> = {}
): VaultRuntimeState {
  return {
    mode: "legacy-indexeddb",
    authorityLabel: "IndexedDB 工作区",
    sync: { conflict: null, lastExternalMessage: null, invalidFiles: [] },
    vaultDirectoryName: null,
    vaultAuthorityEnabled: false,
    connection: "disconnected",
    connectionIssue: null,
    saveBlocked: false,
    reconnectDirty: false,
    experimentalVaultBadge: false,
    blockedActionLabel: "恢复 Vault",
    blockedActionMessage: "",
    ...overrides
  };
}

function createMockElement(tagName = "div") {
  const element = {
    tagName: tagName.toUpperCase(),
    hidden: false,
    textContent: "",
    title: "",
    dataset: {} as DOMStringMap,
    style: { cursor: "" },
    classList: {
      classes: new Set<string>(),
      add(...names: string[]) {
        names.forEach((name) => this.classes.add(name));
      },
      remove(...names: string[]) {
        names.forEach((name) => this.classes.delete(name));
      },
      contains(name: string) {
        return this.classes.has(name);
      }
    },
    children: [] as unknown[],
    innerHTML: "",
    replaceChildren(...nodes: unknown[]) {
      this.children = nodes;
      this.innerHTML = "";
    },
    querySelector(selector: string) {
      if (selector === "strong") {
        return strongChild;
      }
      return null;
    }
  };
  const strongChild = { textContent: "" };
  return element;
}

describe("deriveVaultUiModel", () => {
  test("hides vault controls when feature flag is off", () => {
    const model = deriveVaultUiModel(baseVaultState());
    expect(model.experimentalBadgeVisible).toBe(false);
    expect(model.openVaultButtonVisible).toBe(false);
    expect(model.hideSwitchVaultModeButtons).toBe(true);
    expect(model.hideSwitchLegacyModeButtons).toBe(true);
    expect(model.reconnectBanner.visible).toBe(false);
  });

  test("shows vault controls when authority flag is enabled in vault mode", () => {
    const model = deriveVaultUiModel(
      baseVaultState({
        vaultAuthorityEnabled: true,
        experimentalVaultBadge: true,
        mode: "vault",
        authorityLabel: "Vault · demo"
      })
    );
    expect(model.experimentalBadgeVisible).toBe(true);
    expect(model.hideSwitchVaultModeButtons).toBe(true);
    expect(model.hideSwitchLegacyModeButtons).toBe(false);
    expect(model.authorityLabel).toBe("Vault · demo");
  });

  test.each([
    [
      "handle-missing",
      "重新选择目录",
      "「demo」 句柄已丢失，请重新选择已有 Vault 目录。重连前不会保存任何更改。"
    ],
    [
      "permission-required",
      "重新授权",
      "「demo」 需要重新授权读写权限。重连前不会写入 Vault 或 IndexedDB。"
    ],
    [
      "invalid-vault",
      "重试读取",
      "「demo」 内容无法解析或校验失败，请修复 Vault 文件后重试读取。"
    ],
    [
      "recovery-failed",
      "重试恢复",
      "「demo」 恢复日志未能成功回放，请修复 .actcanvas/recovery 后重试。"
    ],
    [
      "repository-error",
      "重试读取",
      "「demo」 暂时无法读取，请重试或重新选择目录。"
    ]
  ] as const)("maps connection issue %s to button and message", (issue, label, message) => {
    const model = deriveVaultUiModel(
      baseVaultState({
        vaultAuthorityEnabled: true,
        connection: "reconnect-required",
        connectionIssue: issue,
        blockedActionLabel: label,
        blockedActionMessage: message
      })
    );
    expect(model.reconnectButtonLabel).toBe(label);
    expect(model.reconnectBanner.message).toBe(message);
    expect(model.saveBlocked.blocked).toBe(true);
    if (issue === "handle-missing") {
      expect(model.openVaultButtonVisible).toBe(true);
    } else {
      expect(model.openVaultButtonVisible).toBe(false);
    }
  });

  test("restores save indicator model when blocked clears to connected", () => {
    const blocked = deriveVaultUiModel(
      baseVaultState({
        connection: "reconnect-required",
        connectionIssue: "permission-required",
        blockedActionMessage: "需要重新授权"
      })
    );
    const connected = deriveVaultUiModel(
      baseVaultState({
        connection: "connected",
        mode: "vault"
      })
    );
    expect(blocked.saveBlocked.blocked).toBe(true);
    expect(connected.saveBlocked.blocked).toBe(false);

    const saveState = createMockElement();
    const workspaceStorageState = createMockElement();
    renderVaultBlockedSaveIndicator(true, "需要重新授权", {
      saveState: saveState as unknown as HTMLElement,
      workspaceStorageState: workspaceStorageState as unknown as HTMLElement
    });
    expect(saveState.dataset.vaultBlocked).toBe("true");
    expect(saveState.dataset.status).toBe("error");
    expect(workspaceStorageState.textContent).toBe("不可用");

    renderVaultBlockedSaveIndicator(false, "", {
      saveState: saveState as unknown as HTMLElement,
      workspaceStorageState: workspaceStorageState as unknown as HTMLElement
    });
    expect(saveState.dataset.vaultBlocked).toBeUndefined();
    expect(saveState.dataset.status).toBe("idle");
    expect(workspaceStorageState.textContent).toBe("已开启");
    expect(workspaceStorageState.classList.contains("storage-error")).toBe(false);
  });

  test("prioritizes conflict over invalid files and external message", () => {
    const withConflict = deriveConflictBannerModel(
      baseVaultState({
        sync: {
          conflict: {
            conflicts: [{ kind: "version-mismatch", message: "冲突优先" }],
            detectedAt: "2026-01-01T00:00:00.000Z"
          },
          invalidFiles: [{ path: "a.md", message: "无效文件" }],
          lastExternalMessage: "外部消息"
        }
      })
    );
    expect(withConflict.text).toBe("冲突优先");
    expect(withConflict.clickable).toBe(true);

    const withInvalid = deriveConflictBannerModel(
      baseVaultState({
        sync: {
          conflict: null,
          invalidFiles: [{ path: "notes/x.md", line: 3, message: "语法错误" }],
          lastExternalMessage: "外部消息"
        }
      })
    );
    expect(withInvalid.text).toBe("notes/x.md:3 语法错误");
    expect(withInvalid.clickable).toBe(true);

    const withExternal = deriveConflictBannerModel(
      baseVaultState({
        sync: {
          conflict: null,
          invalidFiles: [],
          lastExternalMessage: "外部写入完成"
        }
      })
    );
    expect(withExternal.text).toBe("外部写入完成");
    expect(withExternal.clickable).toBe(false);
  });

  test("uses safe defaults for missing state", () => {
    const model = deriveVaultUiModel(null);
    expect(model.authorityLabel).toBe("IndexedDB 工作区");
    expect(model.reconnectBanner.visible).toBe(false);
    expect(model.reconnectButtonLabel).toBe("恢复 Vault");
    expect(model.conflictBanner.visible).toBe(false);
    expect(model.shouldAutoOpenConflictModal).toBe(false);
  });

  test("does not treat user content as HTML when rendering", () => {
    const payload = '<img src=x onerror="alert(1)">';
    const elements: VaultUiElements = {
      authoritySourceLabel: createMockElement() as unknown as HTMLElement,
      workspaceAuthorityState: createMockElement() as unknown as HTMLElement,
      vaultExperimentalBadge: createMockElement() as unknown as HTMLElement,
      openVaultButton: createMockElement() as unknown as HTMLElement,
      vaultReconnectBanner: createMockElement() as unknown as HTMLElement,
      vaultReconnectMessage: createMockElement() as unknown as HTMLElement,
      vaultReconnectButton: createMockElement() as unknown as HTMLElement,
      vaultSwitchLegacyButton: createMockElement() as unknown as HTMLElement,
      vaultConflictBanner: createMockElement() as unknown as HTMLElement,
      vaultConflictModal: createMockElement() as unknown as HTMLElement,
      vaultConflictMessage: createMockElement() as unknown as HTMLElement,
      vaultExportWarningModal: createMockElement() as unknown as HTMLElement,
      vaultExportWarningList: createMockElement() as unknown as HTMLElement,
      saveState: createMockElement() as unknown as HTMLElement,
      workspaceStorageState: createMockElement() as unknown as HTMLElement
    };
    elements.vaultConflictModal!.hidden = true;

    applyVaultUiModel(
      deriveVaultUiModel(
        baseVaultState({
          authorityLabel: payload,
          connection: "reconnect-required",
          blockedActionMessage: payload,
          sync: {
            conflict: null,
            invalidFiles: [],
            lastExternalMessage: payload
          }
        })
      ),
      elements,
      {
        querySwitchVaultModeButtons: () => [],
        querySwitchLegacyModeButtons: () => [],
        isConflictModalHidden: () => true,
        onAutoOpenConflictModal: () => {}
      }
    );

    expect(elements.authoritySourceLabel!.textContent).toBe(payload);
    expect(elements.vaultReconnectMessage!.textContent).toBe(payload);
    expect(elements.vaultConflictBanner!.textContent).toBe(payload);
    expect((elements.vaultConflictBanner as unknown as ReturnType<typeof createMockElement>).innerHTML).toBe("");

    const list = createMockElement("ul");
    const createdItems: ReturnType<typeof createMockElement>[] = [];
    vi.stubGlobal("document", {
      createElement: (tag: string) => {
        const element = createMockElement(tag);
        if (tag === "li") createdItems.push(element);
        return element;
      }
    });

    openVaultExportWarningModal(
      [{ path: payload, message: payload }],
      {
        vaultExportWarningModal: createMockElement() as unknown as HTMLElement,
        vaultExportWarningList: list as unknown as HTMLElement
      }
    );
    expect(createdItems[0]?.textContent).toContain(payload);
    expect(createdItems[0]?.innerHTML).toBe("");

    vi.unstubAllGlobals();

    const conflictMessage = createMockElement();
    const conflictModal = createMockElement();
    openVaultConflictModal(
      {
        conflicts: [{ kind: "external-dirty", message: payload }],
        detectedAt: "2026-01-01T00:00:00.000Z"
      },
      {
        vaultConflictModal: conflictModal as unknown as HTMLElement,
        vaultConflictMessage: conflictMessage as unknown as HTMLElement
      }
    );
    expect(conflictMessage.textContent).toBe(payload);
    expect(conflictMessage.innerHTML).toBe("");
  });
});
