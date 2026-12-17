import { readOrientation } from "../exif.ts";
import { PhotoImportError, requireImage } from "../import-error.ts";
import { validatePhotoDimensions } from "../limits.ts";
import {
  type BlobEdit,
  fourCC,
  type ParsedPhoto,
  type PhotoBytes,
} from "../photo-bytes.ts";

const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) {
    crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return crc;
});

async function verifyChecksum(
  bytes: PhotoBytes,
  start: number,
  end: number,
): Promise<void> {
  let crc = 0xffffffff;
  let offset = start;
  while (offset < end) {
    const window = await bytes.window(offset);
    const chunk = window.subarray(0, end - offset);
    for (const byte of chunk) {
      crc = (crc >>> 8) ^ (crcTable[(crc ^ byte) & 0xff] ?? 0);
    }
    offset += chunk.length;
  }
  const expected = (await bytes.read(end, 4)).getUint32(0);
  requireImage((crc ^ 0xffffffff) >>> 0 === expected);
}

const bitDepths: Record<number, readonly number[]> = {
  0: [1, 2, 4, 8, 16],
  2: [8, 16],
  3: [1, 2, 4, 8],
  4: [8, 16],
  6: [8, 16],
};

export async function parsePng(bytes: PhotoBytes): Promise<ParsedPhoto> {
  let offset = 8;
  let width = 0;
  let height = 0;
  let sawImageData = false;
  let orientation: number | undefined;
  const edits: BlobEdit[] = [];

  while (offset < bytes.size) {
    const header = await bytes.read(offset, 8);
    const length = header.getUint32(0);
    const type = fourCC(header, 4);
    const data = offset + 8;
    const checksum = data + length;
    const end = checksum + 4;
    requireImage(end <= bytes.size && (offset !== 8 || type === "IHDR"));

    switch (type) {
      case "IHDR": {
        requireImage(offset === 8 && length === 13);
        const info = await bytes.read(data, 13);
        width = info.getUint32(0);
        height = info.getUint32(4);
        validatePhotoDimensions(width, height);
        requireImage(
          bitDepths[info.getUint8(9)]?.includes(info.getUint8(8)) &&
            info.getUint16(10) === 0 &&
            info.getUint8(12) <= 1,
        );
        break;
      }
      case "acTL":
      case "fcTL":
      case "fdAT":
        throw new PhotoImportError("animated");
      case "eXIf":
        requireImage(edits.length === 0);
        orientation ??= await readOrientation(bytes, data, checksum);
        edits.push({ start: offset, end });
        break;
      case "IDAT":
        sawImageData ||= length > 0;
        break;
      case "PLTE":
        requireImage(
          !sawImageData && length >= 3 && length <= 768 && length % 3 === 0,
        );
        break;
      case "IEND":
        requireImage(length === 0 && sawImageData && end === bytes.size);
        await verifyChecksum(bytes, offset + 4, checksum);
        return { width, height, orientation: orientation ?? 1, edits };
      default:
        requireImage(/^[a-z][A-Za-z]{3}$/.test(type));
    }

    await verifyChecksum(bytes, offset + 4, checksum);
    offset = end;
  }

  requireImage(false);
}
