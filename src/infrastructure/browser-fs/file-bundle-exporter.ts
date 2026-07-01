import type { VaultFileSet } from "../../vault/model/entity-types";

export interface VaultBundleFile {
  path: string;
  content: string;
}

export function vaultFileSetToBundle(fileSet: VaultFileSet): VaultBundleFile[] {
  const files: VaultBundleFile[] = [
    { path: fileSet.manifest.path.toString(), content: fileSet.manifest.content }
  ];
  for (const file of fileSet.files) {
    files.push({ path: file.path.toString(), content: file.content });
  }
  for (const file of fileSet.canvasFiles) {
    files.push({ path: file.path.toString(), content: file.content });
  }
  return files;
}

/** Trigger browser downloads for each vault file (fallback when directory picker unavailable). */
export function downloadVaultBundle(fileSet: VaultFileSet): void {
  for (const file of vaultFileSetToBundle(fileSet)) {
    const blob = new Blob([file.content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.path.split("/").pop() || "vault.md";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }
}
