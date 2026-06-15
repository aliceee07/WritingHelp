import type { WorkspaceDocument } from "../domain/types";

const DATABASE_NAME = "actcanvas";
const DATABASE_VERSION = 1;
const WORKSPACE_STORE = "workspace";
const SNAPSHOT_STORE = "snapshots";
const CURRENT_WORKSPACE_KEY = "current";
const MAX_SNAPSHOTS = 10;

export interface WorkspaceSnapshot {
  id: string;
  reason: string;
  createdAt: string;
  document: WorkspaceDocument;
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

export interface WorkspaceRepository {
  load(): Promise<WorkspaceDocument | null>;
  save(document: WorkspaceDocument): Promise<void>;
  reset(): Promise<void>;
  createSnapshot(document: WorkspaceDocument, reason: string): Promise<void>;
  listSnapshots(): Promise<WorkspaceSnapshot[]>;
}

export class IndexedDbWorkspaceRepository implements WorkspaceRepository {
  private constructor(private readonly database: IDBDatabase) {}

  static async open(): Promise<IndexedDbWorkspaceRepository> {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.addEventListener("upgradeneeded", () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(WORKSPACE_STORE)) {
        database.createObjectStore(WORKSPACE_STORE);
      }
      if (!database.objectStoreNames.contains(SNAPSHOT_STORE)) {
        database.createObjectStore(SNAPSHOT_STORE, { keyPath: "id" });
      }
    });
    const database = await requestResult(request);
    return new IndexedDbWorkspaceRepository(database);
  }

  async load(): Promise<WorkspaceDocument | null> {
    const transaction = this.database.transaction(WORKSPACE_STORE, "readonly");
    const request = transaction.objectStore(WORKSPACE_STORE).get(CURRENT_WORKSPACE_KEY);
    const result = await requestResult<WorkspaceDocument | undefined>(request);
    await transactionComplete(transaction);
    return result || null;
  }

  async save(document: WorkspaceDocument): Promise<void> {
    const transaction = this.database.transaction(WORKSPACE_STORE, "readwrite");
    transaction.objectStore(WORKSPACE_STORE).put(structuredClone(document), CURRENT_WORKSPACE_KEY);
    await transactionComplete(transaction);
  }

  async reset(): Promise<void> {
    const transaction = this.database.transaction(WORKSPACE_STORE, "readwrite");
    transaction.objectStore(WORKSPACE_STORE).delete(CURRENT_WORKSPACE_KEY);
    await transactionComplete(transaction);
  }

  async createSnapshot(document: WorkspaceDocument, reason: string): Promise<void> {
    const transaction = this.database.transaction(SNAPSHOT_STORE, "readwrite");
    transaction.objectStore(SNAPSHOT_STORE).put({
      id: `snapshot-${Date.now()}-${crypto.randomUUID()}`,
      reason,
      createdAt: new Date().toISOString(),
      document: structuredClone(document)
    });
    await transactionComplete(transaction);

    const cleanupTransaction = this.database.transaction(SNAPSHOT_STORE, "readwrite");
    const store = cleanupTransaction.objectStore(SNAPSHOT_STORE);
    const snapshots = (await requestResult<Array<{ id: string; createdAt: string }>>(store.getAll())).sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt)
    );
    snapshots.slice(MAX_SNAPSHOTS).forEach((snapshot) => store.delete(snapshot.id));
    await transactionComplete(cleanupTransaction);
  }

  async listSnapshots(): Promise<WorkspaceSnapshot[]> {
    const transaction = this.database.transaction(SNAPSHOT_STORE, "readonly");
    const snapshots = await requestResult<WorkspaceSnapshot[]>(
      transaction.objectStore(SNAPSHOT_STORE).getAll()
    );
    await transactionComplete(transaction);
    return snapshots
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((snapshot) => structuredClone(snapshot));
  }
}
