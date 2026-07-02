export type WorkspaceAuthorityMode = "legacy-indexeddb" | "vault";

const MODE_STORAGE_KEY = "actcanvas.workspace.authority";

export function readPersistedWorkspaceMode(): WorkspaceAuthorityMode {
  if (typeof localStorage === "undefined") return "legacy-indexeddb";
  const value = localStorage.getItem(MODE_STORAGE_KEY);
  return value === "vault" ? "vault" : "legacy-indexeddb";
}

export function persistWorkspaceMode(mode: WorkspaceAuthorityMode): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(MODE_STORAGE_KEY, mode);
}

import type { VaultRepository } from "../vault/repository/vault-repository-types";

export type AuthorityRepositoryKind = VaultRepository["kind"] | "indexeddb" | null;

import type { VaultConnectionState } from "./vault-connection";

export function authoritySourceLabel(
  mode: WorkspaceAuthorityMode,
  detail?: string,
  repositoryKind: AuthorityRepositoryKind = null,
  connection: VaultConnectionState = "connected"
): string {
  if (mode === "vault") {
    if (connection === "reconnect-required") {
      return detail ? `Vault 需重新授权（${detail}）` : "Vault 需重新授权";
    }
    if (connection === "disconnected") {
      return "Vault 未连接";
    }
    if (repositoryKind === "memory" || repositoryKind === "fake-fs") {
      return "Vault 测试适配器（非生产权威源）";
    }
    return detail ? `Markdown Vault（${detail}）` : "Markdown Vault";
  }
  return "IndexedDB 工作区";
}
