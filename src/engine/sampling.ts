/** Converts a global pixel index to its center in normalized image coordinates. */
export function normalizedPixelCenter(
  pixelIndex: number,
  imageExtent: number,
): number {
  return (pixelIndex + 0.5) / imageExtent;
}

/** Samples a seeded grid in image coordinates. The grid size is independent of render resolution. */
export function sampleSeededGrid(
  seed: number,
  u: number,
  v: number,
  cells: number,
): number {
  const x = Math.min(cells - 1, Math.floor(u * cells));
  const y = Math.min(cells - 1, Math.floor(v * cells));

  let hash = seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}
