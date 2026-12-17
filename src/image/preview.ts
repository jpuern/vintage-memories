import { fitWithinMaxEdge } from "../engine/geometry.ts";
import { PhotoImportError } from "./import-error.ts";
import { type InspectedPhoto, inspectPhoto } from "./inspect-photo.ts";
import { imageLimits } from "./limits.ts";
import { seedPhoto } from "./photo-seed.ts";

interface PreviewSize {
  width: number;
  height: number;
}

interface DecodedImage {
  source: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  release(): void;
}

export interface ImportedPhoto {
  file: File;
  seed: number;
  originalSize: PreviewSize;
  canvas: HTMLCanvasElement;
}

function orientSize(size: PreviewSize, orientation: number): PreviewSize {
  return orientation >= 5 ? { width: size.height, height: size.width } : size;
}

export function getPreviewDecodeSize(photo: InspectedPhoto): PreviewSize {
  const displaySize = fitWithinMaxEdge(
    orientSize(photo, photo.orientation),
    imageLimits.previewMaxEdge,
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

export async function decodePreview(
  photo: InspectedPhoto,
  size: PreviewSize,
): Promise<DecodedImage> {
  if (typeof createImageBitmap !== "function") {
    return decodeImageElement(photo.decodeBlob);
  }

  try {
    const bitmap = await createImageBitmap(photo.decodeBlob, {
      resizeWidth: size.width,
      resizeHeight: size.height,
      resizeQuality: "high",
    });

    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch (error) {
    // An older implementation may expose the API without supporting the resize overload.
    if (
      error instanceof TypeError ||
      (error instanceof DOMException && error.name === "NotSupportedError")
    ) {
      return decodeImageElement(photo.decodeBlob);
    }
    throw new PhotoImportError("decode");
  }
}

function orientationMatrix(
  orientation: number,
  { width, height }: PreviewSize,
): [number, number, number, number, number, number] {
  switch (orientation) {
    case 2:
      return [-1, 0, 0, 1, width, 0];
    case 3:
      return [-1, 0, 0, -1, width, height];
    case 4:
      return [1, 0, 0, -1, 0, height];
    case 5:
      return [0, 1, 1, 0, 0, 0];
    case 6:
      return [0, 1, -1, 0, height, 0];
    case 7:
      return [0, -1, -1, 0, height, width];
    case 8:
      return [0, -1, 1, 0, 0, width];
    default:
      return [1, 0, 0, 1, 0, 0];
  }
}

export function renderPreview(
  photo: InspectedPhoto,
  decoded: DecodedImage,
  decodeSize: PreviewSize,
): HTMLCanvasElement {
  const isPreviewSize =
    decoded.width === decodeSize.width && decoded.height === decodeSize.height;
  const isSourceSize =
    decoded.width === photo.width && decoded.height === photo.height;
  if (!isPreviewSize && !isSourceSize) {
    throw new PhotoImportError("decode");
  }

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
    context.setTransform(...orientationMatrix(photo.orientation, decodeSize));
    context.imageSmoothingQuality = "high";
    context.drawImage(
      decoded.source,
      0,
      0,
      decodeSize.width,
      decodeSize.height,
    );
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
  const decoded = await decodePreview(photo, size);

  try {
    signal.throwIfAborted();
    return {
      file,
      seed,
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
