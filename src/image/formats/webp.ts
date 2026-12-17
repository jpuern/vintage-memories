import { hasExifIdentifier, readOrientation } from "../exif.ts";
import { PhotoImportError, requireImage } from "../import-error.ts";
import { validatePhotoDimensions } from "../limits.ts";
import {
  type BlobEdit,
  fourCC,
  type ParsedPhoto,
  type PhotoBytes,
} from "../photo-bytes.ts";

function uint24(view: DataView, offset: number): number {
  return view.getUint16(offset, true) + view.getUint8(offset + 2) * 65536;
}

async function readFrame(
  bytes: PhotoBytes,
  start: number,
  length: number,
  lossless: boolean,
) {
  if (lossless) {
    requireImage(length >= 5);
    const data = await bytes.read(start, 5);
    const bits = data.getUint32(1, true);
    requireImage(data.getUint8(0) === 0x2f && bits >>> 29 === 0);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
  }

  requireImage(length >= 10);
  const data = await bytes.read(start, 10);
  requireImage((data.getUint8(0) & 1) === 0 && uint24(data, 3) === 0x2a019d);
  return {
    width: data.getUint16(6, true) & 0x3fff,
    height: data.getUint16(8, true) & 0x3fff,
  };
}

export async function parseWebp(bytes: PhotoBytes): Promise<ParsedPhoto> {
  const header = await bytes.read(0, 12);
  const end = header.getUint32(4, true) + 8;
  requireImage(end === bytes.size);

  let offset = 12;
  let frame: { width: number; height: number } | undefined;
  let canvas: typeof frame;
  let flags = 0;
  let orientation: number | undefined;
  const edits: BlobEdit[] = [];

  while (offset < end) {
    const chunk = await bytes.read(offset, 8);
    const type = fourCC(chunk);
    const length = chunk.getUint32(4, true);
    const data = offset + 8;
    const next = data + length + (length % 2);
    requireImage(next <= end);
    if (length % 2) {
      requireImage((await bytes.read(next - 1, 1)).getUint8(0) === 0);
    }

    switch (type) {
      case "VP8X": {
        requireImage(offset === 12 && length === 10);
        const extended = await bytes.read(data, 10);
        flags = extended.getUint8(0);
        if (flags & 0x02) {
          throw new PhotoImportError("animated");
        }
        canvas = {
          width: 1 + uint24(extended, 4),
          height: 1 + uint24(extended, 7),
        };
        validatePhotoDimensions(canvas.width, canvas.height);
        break;
      }
      case "ANIM":
      case "ANMF":
        throw new PhotoImportError("animated");
      case "VP8 ":
      case "VP8L":
        requireImage(!frame);
        frame = await readFrame(bytes, data, length, type === "VP8L");
        validatePhotoDimensions(frame.width, frame.height);
        break;
      case "EXIF": {
        requireImage(edits.length === 0);
        const prefix = (await hasExifIdentifier(bytes, data, data + length))
          ? 6
          : 0;
        orientation ??= await readOrientation(
          bytes,
          data + prefix,
          data + length,
        );
        edits.push({ start: offset, end: next });
        break;
      }
    }

    offset = next;
  }

  requireImage(
    frame &&
      (!canvas ||
        (canvas.width === frame.width && canvas.height === frame.height)),
  );
  if (edits.length > 0 || flags & 0x08) {
    const removedBytes = edits.reduce(
      (total, edit) => total + edit.end - edit.start,
      0,
    );
    const riffSize = new Uint8Array(4);
    new DataView(riffSize.buffer).setUint32(0, end - 8 - removedBytes, true);
    if (flags & 0x08) {
      // The flags byte is at offset 20 in the required first VP8X chunk.
      edits.unshift({
        start: 20,
        end: 21,
        replacement: Uint8Array.of(flags & ~0x08),
      });
    }
    edits.unshift({ start: 4, end: 8, replacement: riffSize });
  }

  return { ...frame, orientation: orientation ?? 1, edits };
}
