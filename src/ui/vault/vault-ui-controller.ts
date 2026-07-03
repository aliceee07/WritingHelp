import type { ActCanvasRuntime } from "../../main";
import type { WorkspaceDocument } from "../../domain/types";
import type {
  VaultConflictResolution,
  VaultRuntimeState
} from "../../bootstrap/workspace-session";
import type { VaultExportWarning } from "../../vault/semantic/workspace-field-matrix";
import type { VaultConflictState } from "../../vault/sync/conflict";
import {
  applyVaultUiModel,
  closeVaultConflictModal,
  closeVaultExportWarningModal,
  deriveVaultUiModel,
  openVaultConflictModal,
  openVaultExportWarningModal,
  type VaultUiElements
} from "./vault-ui-view";

export interface VaultUiControllerDeps {
  getRuntime: () => ActCanvasRuntime;
  getCurrentWorkspaceDocument: () => WorkspaceDocument;
  applyVaultDocumentRefresh: (document: WorkspaceDocument) => void;
  confirmDocumentDirtyBeforeSwitch: (proceed: () => void | Promise<void>) => void;
  showToast: (message: string) => void;
  clearWorkspaceLoadIssue: () => void;
  hideWorkspaceMenu: () => void;
  blockAiTaskAction?: () => boolean;
  elements: VaultUiElements;
  querySwitchVaultModeButtons: () => Iterable<HTMLElement>;
  querySwitchLegacyModeButtons: () => Iterable<HTMLElement>;
}

export interface VaultUiController {
  updateVaultUiState(): void;
  applyVaultRuntimeState(vaultState: VaultRuntimeState): void;
  exportWorkspaceVault(confirmed?: boolean): Promise<void>;
  openVaultExportWarningModal(warnings: VaultExportWarning[]): void;
  closeVaultExportWarningModal(): void;
  openVaultConflictModal(conflict: VaultConflictState | null | undefined): void;
  closeVaultConflictModal(): void;
  resolveVaultConflict(resolution: VaultConflictResolution): Promise<void>;
  activateVaultAuthority(): Promise<void>;
  switchToLegacyMode(): Promise<void>;
  reconnectVaultAuthority(): Promise<void>;
  openVaultDirectory(): Promise<void>;
  bind(): void;
  unbind(): void;
}

type VaultUiListener = EventListenerOrEventListenerObject;

export function createVaultUiController(deps: VaultUiControllerDeps): VaultUiController {
  const listeners: Array<{ target: EventTarget; type: string; listener: VaultUiListener }> = [];
  let bound = false;

  function trackListener(target: EventTarget, type: string, listener: VaultUiListener) {
    target.addEventListener(type, listener);
    listeners.push({ target, type, listener });
  }

  function openConflictModal(conflict: VaultConflictState | null | undefined) {
    openVaultConflictModal(conflict, deps.elements);
  }

  function applyVaultRuntimeState(vaultState: VaultRuntimeState) {
    const model = deriveVaultUiModel(vaultState);
    applyVaultUiModel(model, deps.elements, {
      querySwitchVaultModeButtons: deps.querySwitchVaultModeButtons,
      querySwitchLegacyModeButtons: deps.querySwitchLegacyModeButtons,
      isConflictModalHidden: () => Boolean(deps.elements.vaultConflictModal?.hidden),
      onAutoOpenConflictModal: openConflictModal
    });
  }

  function updateVaultUiState() {
    applyVaultRuntimeState(deps.getRuntime().vault.getState());
  }

  async function confirmVaultBlockedAction(proceed: () => void | Promise<void>) {
    await deps.confirmDocumentDirtyBeforeSwitch(async () => {
      const vaultState = deps.getRuntime().vault.getState();
      if (vaultState.saveBlocked && deps.getRuntime().hasPendingChanges()) {
        const confirmed = window.confirm(
          "当前有未保存的修改（保存已阻断）。继续将放弃这些修改，确定吗？"
        );
        if (!confirmed) return;
      }
      await proceed();
    });
  }

  const controller: VaultUiController = {
    updateVaultUiState,
    applyVaultRuntimeState,

    openVaultExportWarningModal(warnings) {
      openVaultExportWarningModal(warnings, deps.elements);
    },

    closeVaultExportWarningModal() {
      closeVaultExportWarningModal(deps.elements);
    },

    openVaultConflictModal: openConflictModal,

    closeVaultConflictModal() {
      closeVaultConflictModal(deps.elements);
    },

    async exportWorkspaceVault(confirmed = false) {
      if (deps.blockAiTaskAction?.()) return;
      deps.hideWorkspaceMenu();
      const document = deps.getCurrentWorkspaceDocument();
      const result = await deps.getRuntime().vault.exportLegacyWorkspace(document, { confirmed });
      if (result.needsConfirmation && result.warnings?.length) {
        controller.openVaultExportWarningModal(result.warnings);
        return;
      }
      if (!result.ok) {
        deps.showToast(result.message || "Vault 导出失败");
        if (result.semanticIssues?.length) {
          console.warn("Vault export semantic issues", result.semanticIssues);
        }
        return;
      }
      deps.showToast(`${result.message}（${result.fileCount} 个文件）`);
    },

    async resolveVaultConflict(resolution) {
      controller.closeVaultConflictModal();
      const result = await deps.getRuntime().vault.resolveConflict(
        resolution,
        deps.getCurrentWorkspaceDocument()
      );
      if (!result.ok) {
        deps.showToast(result.message || "冲突处理失败");
        return;
      }
      if (result.document) deps.applyVaultDocumentRefresh(result.document);
      deps.showToast(result.message);
      updateVaultUiState();
    },

    async activateVaultAuthority() {
      if (!deps.getRuntime().vault.authorityModeEnabled) {
        deps.showToast("Vault 权威模式尚未开放，请使用实验性导出");
        return;
      }
      try {
        deps.hideWorkspaceMenu();
        const result = await deps
          .getRuntime()
          .vault.activateVaultAuthority(deps.getCurrentWorkspaceDocument());
        if (!result.ok) {
          deps.showToast(result.message || "切换失败");
          return;
        }
        if (result.document) deps.applyVaultDocumentRefresh(result.document);
        deps.showToast(result.message);
        updateVaultUiState();
      } catch (error) {
        const canceled = error instanceof Error && error.name === "AbortError";
        deps.showToast(
          canceled ? "已取消选择 Vault 目录" : error instanceof Error ? error.message : "切换失败"
        );
        updateVaultUiState();
      }
    },

    async switchToLegacyMode() {
      await confirmVaultBlockedAction(async () => {
        try {
          deps.hideWorkspaceMenu();
          const legacy = await deps.getRuntime().vault.switchToLegacyMode();
          if (legacy) deps.applyVaultDocumentRefresh(legacy);
          deps.clearWorkspaceLoadIssue();
          deps.showToast("已切回 IndexedDB 权威模式");
          updateVaultUiState();
        } catch (error) {
          deps.showToast(error instanceof Error ? error.message : "无法切回 IndexedDB");
          updateVaultUiState();
        }
      });
    },

    async reconnectVaultAuthority() {
      await confirmVaultBlockedAction(async () => {
        const result = await deps.getRuntime().vault.reconnectVaultAuthority();
        if (!result.ok) {
          deps.showToast(result.message || "恢复失败");
          updateVaultUiState();
          return;
        }
        deps.clearWorkspaceLoadIssue();
        if (result.document) deps.applyVaultDocumentRefresh(result.document);
        deps.showToast(result.message);
        updateVaultUiState();
      });
    },

    async openVaultDirectory() {
      if (!deps.getRuntime().vault.authorityModeEnabled) {
        deps.showToast("Vault 权威模式尚未开放");
        return;
      }
      deps.hideWorkspaceMenu();
      const vaultState = deps.getRuntime().vault.getState();
      if (vaultState.saveBlocked) {
        await controller.reconnectVaultAuthority();
        return;
      }
      await confirmVaultBlockedAction(async () => {
        await controller.activateVaultAuthority();
      });
    },

    bind() {
      if (bound) return;
      bound = true;

      if (deps.elements.vaultReconnectButton) {
        trackListener(deps.elements.vaultReconnectButton, "click", () => {
          void controller.reconnectVaultAuthority();
        });
      }

      if (deps.elements.vaultSwitchLegacyButton) {
        trackListener(deps.elements.vaultSwitchLegacyButton, "click", () => {
          void controller.switchToLegacyMode();
        });
      }

      if (deps.elements.vaultConflictBanner) {
        trackListener(deps.elements.vaultConflictBanner, "click", () => {
          const conflict = deps.getRuntime().vault.getState().sync?.conflict;
          if (conflict?.conflicts?.length) openConflictModal(conflict);
        });
      }

      for (const button of document.querySelectorAll<HTMLElement>("[data-vault-conflict-action]")) {
        trackListener(button, "click", () => {
          const action = button.dataset.vaultConflictAction as VaultConflictResolution | undefined;
          if (action) void controller.resolveVaultConflict(action);
        });
      }

      for (const button of document.querySelectorAll<HTMLElement>("[data-vault-export-action]")) {
        trackListener(button, "click", () => {
          const action = button.dataset.vaultExportAction;
          controller.closeVaultExportWarningModal();
          if (action === "confirm") void controller.exportWorkspaceVault(true);
        });
      }

      trackListener(window, "actcanvas-vault-state", ((event: Event) => {
        const customEvent = event as CustomEvent<VaultRuntimeState | undefined>;
        if (customEvent.detail) applyVaultRuntimeState(customEvent.detail);
        else updateVaultUiState();
      }) as VaultUiListener);

      const runtime = deps.getRuntime() as ActCanvasRuntime & {
        onVaultDocumentRefresh?: (handler: (document: WorkspaceDocument) => void) => void;
      };
      if (typeof runtime.onVaultDocumentRefresh === "function") {
        runtime.onVaultDocumentRefresh((document) => {
          if (!bound) return;
          deps.applyVaultDocumentRefresh(document);
        });
      }
    },

    unbind() {
      for (const { target, type, listener } of listeners) {
        target.removeEventListener(type, listener);
      }
      listeners.length = 0;
      bound = false;
    }
  };

  return controller;
}
