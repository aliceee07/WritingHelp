export type VaultJournalRecoveryState = "none" | "recovered" | "failed";

export class VaultRecoveryFailedError extends Error {
  readonly code = "vault-recovery-failed" as const;

  constructor(message = "Vault 恢复日志未能成功回放，工作区加载已阻止") {
    super(message);
    this.name = "VaultRecoveryFailedError";
  }
}
