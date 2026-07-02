const VAULT_AUTHORITY_STORAGE_KEY = "actcanvas.experimental.vault-authority";
const VAULT_AUTHORITY_STORAGE_VALUE = "enabled";

export interface VaultAuthorityFlagSource {
  search?: string;
  storageValue?: string | null;
  buildTimeEnabled?: boolean;
}

/**
 * Resolves whether experimental Vault authority mode is enabled.
 * Default is off; only explicit dogfood signals enable it.
 */
export function resolveVaultAuthorityEnabled(source: VaultAuthorityFlagSource = {}): boolean {
  const search = source.search ?? (typeof location !== "undefined" ? location.search : "");
  if (new URLSearchParams(search).get("vaultAuthority") === "1") {
    return true;
  }

  const storageValue =
    source.storageValue ??
    (typeof localStorage !== "undefined" ? localStorage.getItem(VAULT_AUTHORITY_STORAGE_KEY) : null);
  if (storageValue === VAULT_AUTHORITY_STORAGE_VALUE) {
    return true;
  }

  if (source.buildTimeEnabled === true) {
    return true;
  }

  return false;
}

export function readVaultAuthorityEnabledFromRuntime(): boolean {
  const buildTimeEnabled =
    typeof import.meta !== "undefined" &&
    (import.meta as ImportMeta & { env?: { VITE_ENABLE_VAULT_AUTHORITY?: string } }).env
      ?.VITE_ENABLE_VAULT_AUTHORITY === "true";
  return resolveVaultAuthorityEnabled({ buildTimeEnabled });
}

export { VAULT_AUTHORITY_STORAGE_KEY, VAULT_AUTHORITY_STORAGE_VALUE };
