/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, test, vi } from "vitest";
import type { ActCanvasRuntime } from "../../src/main";
import type { WorkspaceDocument } from "../../src/domain/types";
import {
  createVaultUiController,
  type VaultUiElements
} from "../../src/ui/vault";

class CountingEventTarget extends EventTarget {
  added = 0;
  removed = 0;

  override addEventListener(
    type: string,
    callback: EventListenerOrEventListenerObject | null,
    options?: AddEventListenerOptions | boolean
  ): void {
    this.added += 1;
    super.addEventListener(type, callback, options);
  }

  override removeEventListener(
    type: string,
    callback: EventListenerOrEventListenerObject | null,
    options?: EventListenerOptions | boolean
  ): void {
    this.removed += 1;
    super.removeEventListener(type, callback, options);
  }
}

const emptyElements = (reconnectButton: HTMLElement): VaultUiElements => ({
  authoritySourceLabel: null,
  workspaceAuthorityState: null,
  vaultExperimentalBadge: null,
  openVaultButton: null,
  vaultReconnectBanner: null,
  vaultReconnectMessage: null,
  vaultReconnectButton: reconnectButton,
  vaultSwitchLegacyButton: null,
  vaultConflictBanner: null,
  vaultConflictModal: null,
  vaultConflictMessage: null,
  vaultExportWarningModal: null,
  vaultExportWarningList: null,
  saveState: null,
  workspaceStorageState: null
});

describe("VaultUiController lifecycle", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("bind is idempotent and unbind suppresses the runtime refresh callback", () => {
    const windowTarget = new CountingEventTarget();
    vi.stubGlobal("window", windowTarget);
    vi.stubGlobal("document", {
      querySelectorAll: () => []
    });

    const reconnectButton = new CountingEventTarget() as unknown as HTMLElement;
    let refreshHandler: ((document: WorkspaceDocument) => void) | null = null;
    const runtime = {
      vault: {
        getState: () => ({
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
          blockedActionMessage: ""
        })
      },
      onVaultDocumentRefresh(handler: (document: WorkspaceDocument) => void) {
        refreshHandler = handler;
      }
    } as unknown as ActCanvasRuntime & {
      onVaultDocumentRefresh(handler: (document: WorkspaceDocument) => void): void;
    };
    const applyRefresh = vi.fn();
    const controller = createVaultUiController({
      getRuntime: () => runtime,
      getCurrentWorkspaceDocument: () => ({} as WorkspaceDocument),
      applyVaultDocumentRefresh: applyRefresh,
      confirmDocumentDirtyBeforeSwitch: (proceed) => {
        void proceed();
      },
      showToast: () => {},
      clearWorkspaceLoadIssue: () => {},
      hideWorkspaceMenu: () => {},
      elements: emptyElements(reconnectButton),
      querySwitchVaultModeButtons: () => [],
      querySwitchLegacyModeButtons: () => []
    });

    controller.bind();
    controller.bind();
    expect((reconnectButton as unknown as CountingEventTarget).added).toBe(1);
    expect(windowTarget.added).toBe(1);

    controller.unbind();
    expect((reconnectButton as unknown as CountingEventTarget).removed).toBe(1);
    expect(windowTarget.removed).toBe(1);

    const refreshAfterUnbind = refreshHandler as unknown as (document: WorkspaceDocument) => void;
    refreshAfterUnbind({} as WorkspaceDocument);
    expect(applyRefresh).not.toHaveBeenCalled();

    controller.bind();
    const refreshAfterRebind = refreshHandler as unknown as (document: WorkspaceDocument) => void;
    refreshAfterRebind({} as WorkspaceDocument);
    expect(applyRefresh).toHaveBeenCalledTimes(1);
  });
});
