import { fitWithinMaxEdge } from "../engine/geometry.ts";
import { drawPhoto, orientSize, type PhotoSize } from "./draw-photo.ts";
import { PhotoImportError } from "./import-error.ts";
import { type InspectedPhoto, inspectPhoto } from "./inspect-photo.ts";
import { imageLimits } from "./limits.ts";
import { seedPhoto } from "./photo-seed.ts";

interface DecodedImage {
  source: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  release(): void;
}

export interface ImportedPhoto {
  file: File;
  seed: number;
  source: InspectedPhoto;
  originalSize: PhotoSize;
  canvas: HTMLCanvasElement;
}

export function getPreviewDecodeSize(
  photo: InspectedPhoto,
  maxEdge: number = imageLimits.previewMaxEdge,
): PhotoSize {
  const displaySize = fitWithinMaxEdge(
    orientSize(photo, photo.orientation),
    maxEdge,
  );
  return orientSize(displaySize, photo.orientation);
}

async function decodeImageElement(blob: Blob): Promise<DecodedImage> {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  const release = () => {
    image.removeAttribute("src");
    URL.revokeObjectURL(url);
  };

  try {
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release,
    };
  } catch {
    release();
    throw new PhotoImportError("decode");
  }
}

export async function decodePhoto(
  photo: InspectedPhoto,
  size?: PhotoSize,
  allowImageElement = true,
): Promise<DecodedImage> {
  if (typeof createImageBitmap !== "function") {
    if (!allowImageElement) throw new PhotoImportError("decode");
    return decodeImageElement(photo.decodeBlob);
  }

  try {
    const bitmap = size
      ? await createImageBitmap(photo.decodeBlob, {
          resizeWidth: size.width,
          resizeHeight: size.height,
          resizeQuality: "high",
        })
      : await createImageBitmap(photo.decodeBlob);

    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch (error) {
    // An older implementation may expose the API without supporting the resize overload.
    if (
      allowImageElement &&
      (error instanceof TypeError ||
        (error instanceof DOMException && error.name === "NotSupportedError"))
    ) {
      return decodeImageElement(photo.decodeBlob);
    }
    throw new PhotoImportError("decode");
  }
}

export function renderPreview(
  photo: InspectedPhoto,
  decoded: DecodedImage,
  decodeSize: PhotoSize,
): HTMLCanvasElement {
  const size = orientSize(decodeSize, photo.orientation);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) {
    releasePreview(canvas);
    throw new PhotoImportError("decode");
  }

  try {
    drawPhoto(context, photo, decoded, decodeSize);
    return canvas;
  } catch {
    releasePreview(canvas);
    throw new PhotoImportError("decode");
  }
}

export function releasePreview(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

export async function importPhoto(
  file: File,
  signal: AbortSignal,
): Promise<ImportedPhoto> {
  const photo = await inspectPhoto(file, signal);
  const seed = await seedPhoto(file, signal);
  const size = getPreviewDecodeSize(photo);
  signal.throwIfAborted();
  const decoded = await decodePhoto(photo, size);

  try {
    signal.throwIfAborted();
    return {
      file,
      seed,
      source: photo,
      originalSize: orientSize(
        { width: photo.width, height: photo.height },
        photo.orientation,
      ),
      canvas: renderPreview(photo, decoded, size),
    };
  } finally {
    decoded.release();
  }
}
