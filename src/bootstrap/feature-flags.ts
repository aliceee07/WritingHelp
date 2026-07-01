export const FEATURE_FLAGS = {
  /** Vault authority mode is experimental; hidden from production UI until fully validated. */
  vaultAuthorityModeEnabled: false,
  browserVaultDirectoryWrite:
    typeof globalThis !== "undefined" &&
    typeof (globalThis as { showDirectoryPicker?: unknown }).showDirectoryPicker === "function"
} as const;
