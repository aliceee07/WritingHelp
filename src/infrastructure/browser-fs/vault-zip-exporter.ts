const ZIP_UTF8_FLAG = 0x0800;

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value: number): Uint8Array {
  return new Uint8Array([value & 0xff, (value >>> 8) & 0xff]);
}

function u32(value: number): Uint8Array {
  return new Uint8Array([
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff
  ]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function encodeName(path: string): Uint8Array {
  return new TextEncoder().encode(path.replace(/\\/g, "/"));
}

export function createVaultZipBlob(fileSet: import("../../vault/model/entity-types").VaultFileSet): Blob {
  const files = [
    { path: fileSet.manifest.path.toString(), content: fileSet.manifest.content },
    ...fileSet.files.map((file) => ({ path: file.path.toString(), content: file.content })),
    ...fileSet.canvasFiles.map((file) => ({ path: file.path.toString(), content: file.content })),
    ...(fileSet.preservedFiles ?? []).map((file) => ({ path: file.path.toString(), content: file.content }))
  ];

  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encodeName(file.path);
    const data = new TextEncoder().encode(file.content);
    const checksum = crc32(data);
    const localHeader = concat([
      u32(0x04034b50),
      u16(20),
      u16(ZIP_UTF8_FLAG),
      u16(0),
      u16(0),
      u16(0),
      u32(checksum),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      name,
      data
    ]);
    parts.push(localHeader);

    const centralHeader = concat([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(ZIP_UTF8_FLAG),
      u16(0),
      u16(0),
      u16(0),
      u32(checksum),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      name
    ]);
    central.push(centralHeader);
    offset += localHeader.length;
  }

  const centralDirectory = concat(central);
  const end = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(centralDirectory.length),
    u32(offset),
    u16(0)
  ]);

  return new Blob([concat([...parts, centralDirectory, end]) as BlobPart], { type: "application/zip" });
}

/** Lightweight local-header reader (legacy tests). */
export function extractVaultZipEntries(zipBytes: Uint8Array): Array<{ path: string; content: string }> {
  const entries: Array<{ path: string; content: string }> = [];
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  let offset = 0;
  while (offset + 4 <= zipBytes.length) {
    const signature = view.getUint32(offset, true);
    if (signature !== 0x04034b50) break;
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const name = new TextDecoder("utf-8").decode(zipBytes.slice(nameStart, nameStart + nameLength));
    const dataStart = nameStart + nameLength + extraLength;
    const data = zipBytes.slice(dataStart, dataStart + compressedSize);
    entries.push({ path: name, content: new TextDecoder("utf-8").decode(data) });
    offset = dataStart + compressedSize;
  }
  return entries;
}

/** Independent central-directory reader for UTF-8 path verification. */
export function readZipEntriesFromCentralDirectory(zipBytes: Uint8Array): Array<{ path: string; content: string }> {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  let eocdOffset = -1;
  for (let index = zipBytes.length - 22; index >= 0; index -= 1) {
    if (view.getUint32(index, true) === 0x06054b50) {
      eocdOffset = index;
      break;
    }
  }
  if (eocdOffset < 0) return [];

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const centralOffset = view.getUint32(eocdOffset + 16, true);
  const entries: Array<{ path: string; content: string }> = [];
  let offset = centralOffset;

  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const nameStart = offset + 46;
    const name = new TextDecoder("utf-8").decode(zipBytes.slice(nameStart, nameStart + nameLength));

    const localNameLength = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength;
    const data = zipBytes.slice(dataStart, dataStart + compressedSize);
    entries.push({ path: name, content: new TextDecoder("utf-8").decode(data) });

    offset = nameStart + nameLength + extraLength + commentLength;
  }

  return entries;
}

export function downloadVaultZip(fileSet: import("../../vault/model/entity-types").VaultFileSet, filename = "actcanvas-vault.zip"): void {
  const blob = createVaultZipBlob(fileSet);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
