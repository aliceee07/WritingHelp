import { readVaultAuthorityEnabledFromRuntime } from "./vault-authority-flag";

export const FEATURE_FLAGS = {
  /** Vault authority mode is experimental; hidden from production UI until dogfood is enabled. */
  vaultAuthorityModeEnabled: readVaultAuthorityEnabledFromRuntime(),
  browserVaultDirectoryWrite:
    typeof globalThis !== "undefined" &&
    typeof (globalThis as { showDirectoryPicker?: unknown }).showDirectoryPicker === "function"
} as const;
