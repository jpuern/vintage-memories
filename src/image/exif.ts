import type { PhotoBytes } from "./photo-bytes.ts";

export async function hasExifIdentifier(
  bytes: PhotoBytes,
  start: number,
  end: number,
): Promise<boolean> {
  if (start + 6 > end) {
    return false;
  }
  const identifier = await bytes.read(start, 6);
  return (
    identifier.getUint32(0) === 0x45786966 && identifier.getUint16(4) === 0
  );
}

// Read Orientation from TIFF IFD0. A broken optional EXIF block is treated as absent.
export async function readOrientation(
  bytes: PhotoBytes,
  start: number,
  end: number,
): Promise<number | undefined> {
  if (start + 8 > end) {
    return undefined;
  }

  const header = await bytes.read(start, 8);
  const byteOrder = header.getUint16(0);
  const littleEndian = byteOrder === 0x4949;
  if (
    (!littleEndian && byteOrder !== 0x4d4d) ||
    header.getUint16(2, littleEndian) !== 42
  ) {
    return undefined;
  }

  const ifdOffset = header.getUint32(4, littleEndian);
  const directory = start + ifdOffset;
  if (ifdOffset < 8 || directory + 2 > end) {
    return undefined;
  }

  const count = (await bytes.read(directory, 2)).getUint16(0, littleEndian);
  const table = directory + 2;
  if (count === 0 || table + count * 12 > end) {
    return undefined;
  }

  const entries = await bytes.read(table, count * 12);
  for (let entry = 0; entry < entries.byteLength; entry += 12) {
    if (entries.getUint16(entry, littleEndian) === 0x0112) {
      const tagType = entries.getUint16(entry + 2, littleEndian);
      const tagCount = entries.getUint32(entry + 4, littleEndian);
      const value = entries.getUint16(entry + 8, littleEndian);
      return tagType === 3 && tagCount === 1 && value >= 1 && value <= 8
        ? value
        : undefined;
    }
  }

  return undefined;
}
