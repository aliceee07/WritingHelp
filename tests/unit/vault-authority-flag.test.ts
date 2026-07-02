/**
 * @vitest-environment node
 */
import { describe, expect, test } from "vitest";
import { FEATURE_FLAGS } from "../../src/bootstrap/feature-flags";
import {
  resolveVaultAuthorityEnabled,
  VAULT_AUTHORITY_STORAGE_KEY,
  VAULT_AUTHORITY_STORAGE_VALUE
} from "../../src/bootstrap/vault-authority-flag";

describe("Vault authority dogfood flag", () => {
  test("default flag is off in test runtime", () => {
    expect(resolveVaultAuthorityEnabled({ search: "", storageValue: null, buildTimeEnabled: false })).toBe(
      false
    );
    expect(FEATURE_FLAGS.vaultAuthorityModeEnabled).toBe(false);
  });

  test("URL and localStorage enable dogfood flag", () => {
    expect(resolveVaultAuthorityEnabled({ search: "?vaultAuthority=1", storageValue: null })).toBe(true);
    expect(
      resolveVaultAuthorityEnabled({
        search: "",
        storageValue: VAULT_AUTHORITY_STORAGE_VALUE
      })
    ).toBe(true);
    expect(resolveVaultAuthorityEnabled({ search: "", storageValue: "disabled" })).toBe(false);
    expect(resolveVaultAuthorityEnabled({ search: "?vaultAuthority=0", storageValue: null })).toBe(false);
    expect(VAULT_AUTHORITY_STORAGE_KEY).toBe("actcanvas.experimental.vault-authority");
  });
});
