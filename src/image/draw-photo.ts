import { PhotoImportError } from "./import-error.ts";
import type { InspectedPhoto } from "./inspect-photo.ts";

export interface PhotoSize {
  width: number;
  height: number;
}

export function orientSize(size: PhotoSize, orientation: number): PhotoSize {
  return orientation >= 5 ? { width: size.height, height: size.width } : size;
}

function orientationMatrix(
  orientation: number,
  { width, height }: PhotoSize,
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

export function drawPhoto(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  photo: InspectedPhoto,
  source: PhotoSize & { source: ImageBitmap | HTMLImageElement },
  size: PhotoSize,
): void {
  const isTargetSize =
    source.width === size.width && source.height === size.height;
  const isSourceSize =
    source.width === photo.width && source.height === photo.height;
  if (!isTargetSize && !isSourceSize) {
    throw new PhotoImportError("decode");
  }
  context.setTransform(...orientationMatrix(photo.orientation, size));
  context.imageSmoothingQuality = "high";
  context.drawImage(source.source, 0, 0, size.width, size.height);
  context.resetTransform();
}
