import { lerp } from "./effects.ts";
import { sampleSeededGrid } from "./sampling.ts";

export function effectSeed(seed: number, kind: string): number {
  let hash = seed ^ 0x811c9dc5;
  for (let i = 0; i < kind.length; i++) {
    hash = Math.imul(hash ^ kind.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}

export function randomSequence(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function createField(
  seed: number,
  cells: number,
): (u: number, v: number) => number {
  const grid = Math.max(1, Math.round(cells));
  const stride = grid + 1;
  const values = Float32Array.from({ length: stride * stride }, (_, index) =>
    sampleSeededGrid(
      seed,
      ((index % stride) + 0.5) / stride,
      (Math.floor(index / stride) + 0.5) / stride,
      stride,
    ),
  );

  return (u, v) => {
    const x = u * grid;
    const y = v * grid;
    const left = Math.min(grid - 1, Math.floor(x));
    const top = Math.min(grid - 1, Math.floor(y));
    const dx = x - left;
    const dy = y - top;
    const start = top * stride + left;
    const sx = dx * dx * (3 - 2 * dx);
    const sy = dy * dy * (3 - 2 * dy);
    return lerp(
      lerp(values[start] ?? 0, values[start + 1] ?? 0, sx),
      lerp(values[start + stride] ?? 0, values[start + stride + 1] ?? 0, sx),
      sy,
    );
  };
}
