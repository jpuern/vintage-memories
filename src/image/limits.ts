export const mib = 1024 * 1024;

export const imageLimits = {
  maxFileBytes: 64 * mib,
  maxPixels: 24_000_000,
  previewMaxEdge: 1280,
} as const;
