import { parseJpeg } from "./formats/jpeg.ts";
import { parsePng } from "./formats/png.ts";
import { parseWebp } from "./formats/webp.ts";
import { PhotoImportError } from "./import-error.ts";
import { validatePhotoSize } from "./limits.ts";
import {
  type BlobEdit,
  fourCC,
  type ParsedPhoto,
  PhotoBytes,
} from "./photo-bytes.ts";

type PhotoMime = "image/jpeg" | "image/png" | "image/webp";

export interface InspectedPhoto {
  mime: PhotoMime;
  width: number;
  height: number;
  orientation: number;
  decodeBlob: Blob;
}

function createDecodeBlob(
  file: Blob,
  mime: PhotoMime,
  edits: BlobEdit[],
): Blob {
  if (edits.length === 0) {
    return file.type === mime ? file : file.slice(0, file.size, mime);
  }

  const parts: BlobPart[] = [];
  let start = 0;
  for (const edit of edits) {
    parts.push(file.slice(start, edit.start));
    if (edit.replacement) {
      parts.push(edit.replacement);
    }
    start = edit.end;
  }
  return new Blob([...parts, file.slice(start)], { type: mime });
}

export async function inspectPhoto(
  file: Blob,
  signal?: AbortSignal,
): Promise<InspectedPhoto> {
  validatePhotoSize(file.size);
  const bytes = new PhotoBytes(file, signal);
  const prefix = await bytes.read(0, Math.min(12, file.size));

  let mime: PhotoMime;
  let parsed: ParsedPhoto;
  if (prefix.byteLength >= 2 && prefix.getUint16(0) === 0xffd8) {
    mime = "image/jpeg";
    parsed = await parseJpeg(bytes);
  } else if (
    prefix.byteLength >= 8 &&
    prefix.getUint32(0) === 0x89504e47 &&
    prefix.getUint32(4) === 0x0d0a1a0a
  ) {
    mime = "image/png";
    parsed = await parsePng(bytes);
  } else if (
    prefix.byteLength >= 12 &&
    fourCC(prefix) === "RIFF" &&
    fourCC(prefix, 8) === "WEBP"
  ) {
    mime = "image/webp";
    parsed = await parseWebp(bytes);
  } else {
    throw new PhotoImportError("unsupported");
  }

  const { width, height, orientation, edits } = parsed;
  return {
    width,
    height,
    orientation,
    mime,
    decodeBlob: createDecodeBlob(file, mime, edits),
  };
}
