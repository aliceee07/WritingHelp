import type { WorkspaceDocument } from "../../domain/types";

const DATABASE_NAME = "actcanvas-vault-cache";
const DATABASE_VERSION = 1;
const CACHE_STORE = "cache";
const HANDLE_STORE = "handles";
const CURRENT_CACHE_KEY = "current";

export interface VaultCacheRecord {
  vaultId: string;
  document: WorkspaceDocument;
  fileHashes: Record<string, string>;
  updatedAt: string;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(request.error || new Error("IndexedDB request failed")), {
      once: true
    });
  });
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener("complete", () => resolve(), { once: true });
    transaction.addEventListener(
      "abort",
      () => reject(transaction.error || new Error("IndexedDB transaction aborted")),
      { once: true }
    );
    transaction.addEventListener(
      "error",
      () => reject(transaction.error || new Error("IndexedDB transaction failed")),
      { once: true }
    );
  });
}

export class VaultCacheRepository {
  private constructor(private readonly database: IDBDatabase) {}

  static async open(): Promise<VaultCacheRepository> {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.addEventListener("upgradeneeded", () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(CACHE_STORE)) {
        database.createObjectStore(CACHE_STORE);
      }
      if (!database.objectStoreNames.contains(HANDLE_STORE)) {
        database.createObjectStore(HANDLE_STORE);
      }
    });
    const database = await requestResult(request);
    return new VaultCacheRepository(database);
  }

  async loadCache(): Promise<VaultCacheRecord | null> {
    const transaction = this.database.transaction(CACHE_STORE, "readonly");
    const result = await requestResult<VaultCacheRecord | undefined>(
      transaction.objectStore(CACHE_STORE).get(CURRENT_CACHE_KEY)
    );
    await transactionComplete(transaction);
    return result ? structuredClone(result) : null;
  }

  async saveCache(record: VaultCacheRecord): Promise<void> {
    const transaction = this.database.transaction(CACHE_STORE, "readwrite");
    transaction.objectStore(CACHE_STORE).put(structuredClone(record), CURRENT_CACHE_KEY);
    await transactionComplete(transaction);
  }

  async clearCache(): Promise<void> {
    const transaction = this.database.transaction(CACHE_STORE, "readwrite");
    transaction.objectStore(CACHE_STORE).delete(CURRENT_CACHE_KEY);
    await transactionComplete(transaction);
  }

  async saveDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
    const transaction = this.database.transaction(HANDLE_STORE, "readwrite");
    transaction.objectStore(HANDLE_STORE).put(handle, CURRENT_CACHE_KEY);
    await transactionComplete(transaction);
  }

  async loadDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
    const transaction = this.database.transaction(HANDLE_STORE, "readonly");
    const result = await requestResult<FileSystemDirectoryHandle | undefined>(
      transaction.objectStore(HANDLE_STORE).get(CURRENT_CACHE_KEY)
    );
    await transactionComplete(transaction);
    return result ?? null;
  }

  async clearDirectoryHandle(): Promise<void> {
    const transaction = this.database.transaction(HANDLE_STORE, "readwrite");
    transaction.objectStore(HANDLE_STORE).delete(CURRENT_CACHE_KEY);
    await transactionComplete(transaction);
  }
}
