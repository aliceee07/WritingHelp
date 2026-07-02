type PermissionCapableHandle = FileSystemDirectoryHandle & {
  queryPermission?: (descriptor: { mode: "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (descriptor: { mode: "readwrite" }) => Promise<PermissionState>;
};

export type VaultPermissionResult =
  | { ok: true; state: PermissionState }
  | { ok: false; error: unknown };

function asPermissionHandle(handle: FileSystemDirectoryHandle): PermissionCapableHandle {
  return handle as PermissionCapableHandle;
}

export async function queryVaultDirectoryPermission(
  handle: FileSystemDirectoryHandle
): Promise<PermissionState> {
  const result = await safeQueryVaultDirectoryPermission(handle);
  if (!result.ok) {
    throw result.error instanceof Error ? result.error : new Error(String(result.error));
  }
  return result.state;
}

export async function requestVaultDirectoryPermission(
  handle: FileSystemDirectoryHandle
): Promise<PermissionState> {
  const result = await safeRequestVaultDirectoryPermission(handle);
  if (!result.ok) {
    throw result.error instanceof Error ? result.error : new Error(String(result.error));
  }
  return result.state;
}

export async function safeQueryVaultDirectoryPermission(
  handle: FileSystemDirectoryHandle
): Promise<VaultPermissionResult> {
  const capable = asPermissionHandle(handle);
  if (!capable.queryPermission) {
    return { ok: true, state: "granted" };
  }
  try {
    const state = await capable.queryPermission({ mode: "readwrite" });
    return { ok: true, state };
  } catch (error) {
    return { ok: false, error };
  }
}

export async function safeRequestVaultDirectoryPermission(
  handle: FileSystemDirectoryHandle
): Promise<VaultPermissionResult> {
  const capable = asPermissionHandle(handle);
  if (!capable.requestPermission) {
    return { ok: true, state: "granted" };
  }
  try {
    const state = await capable.requestPermission({ mode: "readwrite" });
    return { ok: true, state };
  } catch (error) {
    return { ok: false, error };
  }
}
