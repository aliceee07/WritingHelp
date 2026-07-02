export type VaultConnectionState = "connected" | "reconnect-required" | "disconnected";

export type VaultConnectionIssue =
  | "permission-required"
  | "handle-missing"
  | "invalid-vault"
  | "recovery-failed"
  | "repository-error"
  | null;
