import { hasExifIdentifier, readOrientation } from "../exif.ts";
import { requireImage } from "../import-error.ts";
import { validatePhotoDimensions } from "../limits.ts";
import type { BlobEdit, ParsedPhoto, PhotoBytes } from "../photo-bytes.ts";

const startOfFrame = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

// Entropy-coded data escapes 0xff and can contain restart markers between blocks.
async function findScanEnd(bytes: PhotoBytes, start: number): Promise<number> {
  let offset = start;
  let markerStart = -1;
  while (offset < bytes.size) {
    const window = await bytes.window(offset);
    let index = 0;
    while (index < window.length) {
      if (markerStart === -1) {
        index = window.indexOf(0xff, index);
        if (index === -1) {
          break;
        }
        markerStart = offset + index;
      } else {
        const value = window[index] ?? 0;
        if (value !== 0xff) {
          if (value !== 0 && (value < 0xd0 || value > 0xd7)) {
            return markerStart;
          }
          markerStart = -1;
        }
      }
      index++;
    }
    offset += window.length;
  }
  requireImage(false);
}

export async function parseJpeg(bytes: PhotoBytes): Promise<ParsedPhoto> {
  let offset = 2;
  let width = 0;
  let height = 0;
  let orientation: number | undefined;
  let sawScan = false;
  const edits: BlobEdit[] = [];

  while (offset < bytes.size) {
    const markerStart = offset;
    requireImage((await bytes.read(offset++, 1)).getUint8(0) === 0xff);
    let marker: number;
    do {
      marker = (await bytes.read(offset++, 1)).getUint8(0);
    } while (marker === 0xff);

    if (marker === 0xd9) {
      requireImage(width && sawScan);
      return { width, height, orientation: orientation ?? 1, edits };
    }
    if (marker === 0x01) {
      continue;
    }
    requireImage(marker >= 0xc0 && !(marker >= 0xd0 && marker <= 0xd8));
    const length = (await bytes.read(offset, 2)).getUint16(0);
    const end = offset + length;
    requireImage(length >= 2 && end <= bytes.size);
    const data = offset + 2;

    if (startOfFrame.has(marker)) {
      requireImage(!width && length >= 8);
      const frame = await bytes.read(data, 6);
      height = frame.getUint16(1);
      width = frame.getUint16(3);
      const components = frame.getUint8(5);
      requireImage(components && length === 8 + 3 * components);
      validatePhotoDimensions(width, height);
    } else if (marker === 0xe1 && (await hasExifIdentifier(bytes, data, end))) {
      requireImage(edits.length === 0);
      orientation = await readOrientation(bytes, data + 6, end);
      edits.push({ start: markerStart, end });
    }

    if (marker === 0xda) {
      requireImage(width && length >= 6);
      const components = (await bytes.read(data, 1)).getUint8(0);
      requireImage(components && length === 6 + 2 * components);
      sawScan = true;
      offset = await findScanEnd(bytes, end);
    } else {
      offset = end;
    }
  }

  requireImage(false);
}
