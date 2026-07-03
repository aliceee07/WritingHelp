import type { VaultRuntimeState } from "../../bootstrap/workspace-session";
import type { VaultExportWarning } from "../../vault/semantic/workspace-field-matrix";
import type { VaultConflictState } from "../../vault/sync/conflict";

export interface VaultUiElements {
  authoritySourceLabel: HTMLElement | null;
  workspaceAuthorityState: HTMLElement | null;
  vaultExperimentalBadge: HTMLElement | null;
  openVaultButton: HTMLElement | null;
  vaultReconnectBanner: HTMLElement | null;
  vaultReconnectMessage: HTMLElement | null;
  vaultReconnectButton: HTMLElement | null;
  vaultSwitchLegacyButton: HTMLElement | null;
  vaultConflictBanner: HTMLElement | null;
  vaultConflictModal: HTMLElement | null;
  vaultConflictMessage: HTMLElement | null;
  vaultExportWarningModal: HTMLElement | null;
  vaultExportWarningList: HTMLElement | null;
  saveState: HTMLElement | null;
  workspaceStorageState: HTMLElement | null;
}

export interface VaultConflictBannerModel {
  visible: boolean;
  text: string;
  clickable: boolean;
  title: string;
}

export interface VaultSaveBlockedModel {
  blocked: boolean;
  indicatorMessage: string;
  blockedTitle: string;
}

export interface VaultUiModel {
  authorityLabel: string;
  experimentalBadgeVisible: boolean;
  openVaultButtonVisible: boolean;
  hideSwitchVaultModeButtons: boolean;
  hideSwitchLegacyModeButtons: boolean;
  reconnectBanner: {
    visible: boolean;
    message: string;
  };
  reconnectButtonLabel: string;
  saveBlocked: VaultSaveBlockedModel;
  conflictBanner: VaultConflictBannerModel;
  shouldAutoOpenConflictModal: boolean;
  activeConflict: VaultConflictState | null;
}

const DEFAULT_AUTHORITY_LABEL = "IndexedDB 工作区";
const DEFAULT_RECONNECT_MESSAGE = "Vault 连接不可用。重连前不会写入 Vault 或 IndexedDB。";
const DEFAULT_BLOCKED_TITLE = "Vault 连接不可用，重连前不会写入任何存储。";
const DEFAULT_RECONNECT_BUTTON = "恢复 Vault";
const DEFAULT_CONFLICT_MESSAGE = "外部文件与本地修改发生冲突。";

export function deriveConflictBannerModel(
  vaultState: Partial<VaultRuntimeState> | null | undefined
): VaultConflictBannerModel {
  const conflict = vaultState?.sync?.conflict;
  if (conflict?.conflicts?.length) {
    return {
      visible: true,
      text: conflict.conflicts
        .map((item) => item.message)
        .slice(0, 2)
        .join("；"),
      clickable: true,
      title: "点击处理冲突"
    };
  }
  if (vaultState?.sync?.invalidFiles?.length) {
    return {
      visible: true,
      text: vaultState.sync.invalidFiles
        .map((item) => `${item.path}:${item.line ?? "?"} ${item.message}`)
        .slice(0, 2)
        .join("；"),
      clickable: true,
      title: "点击处理冲突"
    };
  }
  if (vaultState?.sync?.lastExternalMessage) {
    return {
      visible: true,
      text: vaultState.sync.lastExternalMessage,
      clickable: false,
      title: ""
    };
  }
  return {
    visible: false,
    text: "",
    clickable: false,
    title: ""
  };
}

export function deriveVaultUiModel(
  vaultState: Partial<VaultRuntimeState> | null | undefined
): VaultUiModel {
  const state = vaultState ?? {};
  const reconnectRequired = state.connection === "reconnect-required";
  const vaultAuthorityEnabled = Boolean(state.vaultAuthorityEnabled);
  const mode = state.mode ?? "legacy-indexeddb";
  const conflict = state.sync?.conflict ?? null;
  const conflictBanner = deriveConflictBannerModel(state);

  return {
    authorityLabel: state.authorityLabel || DEFAULT_AUTHORITY_LABEL,
    experimentalBadgeVisible: Boolean(state.experimentalVaultBadge),
    openVaultButtonVisible:
      vaultAuthorityEnabled && reconnectRequired && state.connectionIssue === "handle-missing",
    hideSwitchVaultModeButtons: !vaultAuthorityEnabled || mode === "vault",
    hideSwitchLegacyModeButtons: mode !== "vault" || !vaultAuthorityEnabled,
    reconnectBanner: {
      visible: reconnectRequired,
      message: state.blockedActionMessage || DEFAULT_RECONNECT_MESSAGE
    },
    reconnectButtonLabel: state.blockedActionLabel || DEFAULT_RECONNECT_BUTTON,
    saveBlocked: {
      blocked: reconnectRequired,
      indicatorMessage: state.blockedActionMessage || "",
      blockedTitle: state.blockedActionMessage || DEFAULT_BLOCKED_TITLE
    },
    conflictBanner,
    shouldAutoOpenConflictModal: Boolean(conflict?.conflicts?.length),
    activeConflict: conflict
  };
}

export function renderVaultBlockedSaveIndicator(
  blocked: boolean,
  message: string,
  elements: Pick<VaultUiElements, "saveState" | "workspaceStorageState">
): void {
  const { saveState, workspaceStorageState } = elements;
  if (!saveState) return;

  if (blocked) {
    saveState.dataset.vaultBlocked = "true";
    saveState.dataset.status = "error";
    const label = saveState.querySelector("strong");
    if (label) label.textContent = "保存已阻断";
    if (workspaceStorageState) {
      workspaceStorageState.textContent = "不可用";
      workspaceStorageState.classList.add("storage-error");
    }
    saveState.title = message || DEFAULT_BLOCKED_TITLE;
    return;
  }

  if (saveState.dataset.vaultBlocked !== "true") return;
  delete saveState.dataset.vaultBlocked;
  saveState.dataset.status = "idle";
  const label = saveState.querySelector("strong");
  if (label) label.textContent = "准备就绪";
  if (workspaceStorageState) {
    workspaceStorageState.textContent = "已开启";
    workspaceStorageState.classList.remove("storage-error");
  }
  saveState.title = "";
}

export interface ApplyVaultUiModelOptions {
  querySwitchVaultModeButtons: () => Iterable<HTMLElement>;
  querySwitchLegacyModeButtons: () => Iterable<HTMLElement>;
  isConflictModalHidden: () => boolean;
  onAutoOpenConflictModal: (conflict: VaultConflictState) => void;
}

export function applyVaultUiModel(
  model: VaultUiModel,
  elements: VaultUiElements,
  options: ApplyVaultUiModelOptions
): void {
  if (elements.authoritySourceLabel) {
    elements.authoritySourceLabel.textContent = model.authorityLabel;
  }
  if (elements.workspaceAuthorityState) {
    elements.workspaceAuthorityState.textContent = model.authorityLabel;
  }
  if (elements.vaultExperimentalBadge) {
    elements.vaultExperimentalBadge.hidden = !model.experimentalBadgeVisible;
  }
  if (elements.openVaultButton) {
    elements.openVaultButton.hidden = !model.openVaultButtonVisible;
  }

  for (const button of options.querySwitchVaultModeButtons()) {
    button.hidden = model.hideSwitchVaultModeButtons;
  }
  for (const button of options.querySwitchLegacyModeButtons()) {
    button.hidden = model.hideSwitchLegacyModeButtons;
  }

  if (elements.vaultReconnectBanner) {
    elements.vaultReconnectBanner.hidden = !model.reconnectBanner.visible;
    if (model.reconnectBanner.visible && elements.vaultReconnectMessage) {
      elements.vaultReconnectMessage.textContent = model.reconnectBanner.message;
    }
  }
  if (elements.vaultReconnectButton) {
    elements.vaultReconnectButton.textContent = model.reconnectButtonLabel;
  }

  renderVaultBlockedSaveIndicator(
    model.saveBlocked.blocked,
    model.saveBlocked.indicatorMessage,
    elements
  );

  if (elements.vaultConflictBanner) {
    elements.vaultConflictBanner.hidden = !model.conflictBanner.visible;
    elements.vaultConflictBanner.textContent = model.conflictBanner.text;
    elements.vaultConflictBanner.style.cursor = model.conflictBanner.clickable ? "pointer" : "";
    elements.vaultConflictBanner.title = model.conflictBanner.title;
  }

  if (
    model.shouldAutoOpenConflictModal &&
    model.activeConflict &&
    options.isConflictModalHidden()
  ) {
    options.onAutoOpenConflictModal(model.activeConflict);
  }
}

export function openVaultExportWarningModal(
  warnings: VaultExportWarning[],
  elements: Pick<VaultUiElements, "vaultExportWarningModal" | "vaultExportWarningList">
): void {
  const { vaultExportWarningModal, vaultExportWarningList } = elements;
  if (!vaultExportWarningModal || !vaultExportWarningList) return;
  vaultExportWarningList.replaceChildren(
    ...warnings.map((warning) => {
      const item = document.createElement("li");
      item.textContent = `${warning.path}: ${warning.message}`;
      return item;
    })
  );
  vaultExportWarningModal.hidden = false;
}

export function closeVaultExportWarningModal(
  elements: Pick<VaultUiElements, "vaultExportWarningModal">
): void {
  if (elements.vaultExportWarningModal) {
    elements.vaultExportWarningModal.hidden = true;
  }
}

export function openVaultConflictModal(
  conflict: VaultConflictState | null | undefined,
  elements: Pick<VaultUiElements, "vaultConflictModal" | "vaultConflictMessage">
): void {
  if (!elements.vaultConflictModal) return;
  const message =
    conflict?.conflicts?.map((item) => item.message).join("；") || DEFAULT_CONFLICT_MESSAGE;
  if (elements.vaultConflictMessage) {
    elements.vaultConflictMessage.textContent = message;
  }
  elements.vaultConflictModal.hidden = false;
}

export function closeVaultConflictModal(
  elements: Pick<VaultUiElements, "vaultConflictModal">
): void {
  if (elements.vaultConflictModal) {
    elements.vaultConflictModal.hidden = true;
  }
}
