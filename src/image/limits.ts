import { PhotoImportError, requireImage } from "./import-error.ts";

export const mib = 1024 * 1024;

export const imageLimits = {
  maxFileBytes: 64 * mib,
  maxPixels: 24_000_000,
  previewMaxEdge: 1280,
  viewerMaxEdge: 2048,
  viewerMaxPixels: 2_000_000,
} as const;

export function validatePhotoSize(size: number): void {
  if (size === 0) {
    throw new PhotoImportError("empty");
  }
  if (size > imageLimits.maxFileBytes) {
    throw new PhotoImportError("size");
  }
}

export function validatePhotoDimensions(width: number, height: number): void {
  requireImage(width > 0 && height > 0);
  if (width > imageLimits.maxPixels / height) {
    throw new PhotoImportError("resolution");
  }
}
