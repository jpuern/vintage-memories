import { clampUnit, type EffectContext, lerp, smoothstep } from "./effects.ts";
import { createField } from "./fields.ts";

export interface Plane {
  width: number;
  height: number;
  data: Uint8Array;
}
export interface SurfacePlane extends Plane {
  levels?: readonly Plane[];
}
export type Placement = "surface" | "edge" | "corner" | "crease" | "dust";

export interface WearShape {
  marginWidth?: number;
  cornerWeights?: readonly [number, number, number, number];
}

export function mipmaps(plane: Plane): Plane[] {
  const levels = [plane];
  let previous = plane;
  while (previous.width > 1 && previous.height > 1) {
    const width = Math.max(1, Math.floor(previous.width / 2));
    const height = Math.max(1, Math.floor(previous.height / 2));
    const data = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = 2 * y * previous.width + 2 * x;
        data[y * width + x] = Math.round(
          ((previous.data[a] ?? 0) +
            (previous.data[a + 1] ?? 0) +
            (previous.data[a + previous.width] ?? 0) +
            (previous.data[a + previous.width + 1] ?? 0)) /
            4,
        );
      }
    }
    previous = { width, height, data };
    levels.push(previous);
  }
  return levels;
}

function gridSampler(plane: Plane, columns = 1, rows = 1) {
  const width = plane.width / columns;
  const height = plane.height / rows;
  return (u: number, v: number, cellX: number, cellY: number): number => {
    const x = clampUnit(u) * (width - 1);
    const y = clampUnit(v) * (height - 1);
    const left = Math.floor(x);
    const top = Math.floor(y);
    const right = Math.min(left + 1, width - 1);
    const bottom = Math.min(top + 1, height - 1);
    const offset = cellY * height * plane.width + cellX * width;
    const a = offset + top * plane.width;
    const b = offset + bottom * plane.width;
    return (
      lerp(
        lerp(plane.data[a + left] ?? 0, plane.data[a + right] ?? 0, x - left),
        lerp(plane.data[b + left] ?? 0, plane.data[b + right] ?? 0, x - left),
        y - top,
      ) / 255
    );
  };
}

const wrap = (n: number) => n - Math.floor(n);

function compileMargin(
  seed: number,
  width: number,
  spanX: number,
  spanY: number,
  halfPixel: number,
) {
  const continuity = createField(seed ^ 0x548f2c, 11);
  const fibers = createField(seed ^ 0xa7d410, 117);
  return (u: number, v: number, distance: number, abrasion: number) => {
    // Sample the sheet across the join of two edges, so thickness and tint
    // stay continuous around a corner even when the nearest edge switches.
    const patch = continuity(u * spanX, v * spanY);
    const fiber = fibers(u * spanX, v * spanY);
    const thickness = width * (0.57 + 0.59 * patch + 0.24 * fiber);
    const feather = Math.max(halfPixel, thickness * 0.32);
    const coverage =
      (1 -
        smoothstep(
          Math.max(0, thickness - feather),
          thickness + feather,
          distance,
        )) *
      (0.37 + 0.33 * patch + 0.17 * fiber);
    const localized = abrasion * (0.08 + 0.58 * smoothstep(0.34, 0.76, patch));
    return Math.max(coverage, localized);
  };
}

export function compileSampler(
  plane: SurfacePlane,
  placement: Placement,
  { spanX, spanY, seed, samplingEdge }: EffectContext,
  creaseLight = false,
  scale = 1,
  wear?: WearShape,
): (u: number, v: number) => number {
  const short = Math.min(spanX, spanY);
  const stretchX = spanX / short;
  const stretchY = spanY / short;
  const phase = (seed & 0xffff) / 65536;
  const stride = (seed >>> 16) % 4;
  const edgeDepth = 0.015 * scale;
  const margin =
    wear?.marginWidth &&
    compileMargin(
      seed,
      wear.marginWidth,
      spanX,
      spanY,
      0.5 / (short * samplingEdge),
    );
  const cornerSize = 0.075 * scale;
  const creaseSize = 0.12 * scale;

  if (placement === "surface") {
    const levels = plane.levels ?? [plane];
    const downsample = Math.max(
      0,
      Math.log2(plane.width / (short * samplingEdge)),
    );
    const index = Math.min(levels.length - 1, Math.floor(downsample));
    const low = gridSampler(levels[index] ?? plane);
    const high = gridSampler(levels[index + 1] ?? levels[index] ?? plane);
    const mix = wrap(downsample);
    return (u, v) => {
      const x = wrap(u * stretchX + phase);
      const y = wrap(v * stretchY + phase * 0.73);
      return lerp(low(x, y, 0, 0), high(x, y, 0, 0), mix);
    };
  }

  const sample = gridSampler(
    plane,
    placement === "corner" || placement === "crease" ? 2 : 1,
    placement === "edge"
      ? 4
      : placement === "corner" || placement === "crease"
        ? 2
        : 1,
  );

  if (placement === "dust") {
    return (u, v) => {
      const near = Math.min(
        u * stretchX,
        (1 - u) * stretchX,
        v * stretchY,
        (1 - v) * stretchY,
      );
      const weight = Math.max(0, 1 - near * 3.3);
      return weight > 0
        ? sample(wrap(u * stretchX + phase), wrap(v * stretchY + phase), 0, 0) *
            weight
        : 0;
    };
  }

  return (u, v) => {
    const right = u >= 0.5;
    const bottom = v >= 0.5;
    const x = Math.min(u, 1 - u) * stretchX;
    const y = Math.min(v, 1 - v) * stretchY;
    if (placement === "edge") {
      const vertical = x < y;
      const distance = vertical ? x : y;
      if (distance >= edgeDepth) return 0;
      const along =
        (vertical ? v * stretchY : u * stretchX) * (margin ? 1.85 : 2.7) +
        phase;
      const side = vertical ? Number(right) : 2 + Number(bottom);
      const abrasion = sample(
        wrap(along),
        distance / edgeDepth,
        0,
        (Math.floor(along) + side + stride) % 4,
      );
      return margin ? margin(u, v, distance, abrasion) : abrasion;
    }
    const corner = (Number(right) + 2 * Number(bottom) + stride) % 4;
    if (placement === "corner") {
      return x < cornerSize && y < cornerSize
        ? sample(x / cornerSize, y / cornerSize, corner % 2, corner >>> 1) *
            (wear?.cornerWeights?.[corner] ?? 1)
        : 0;
    }
    // Paired cells share the same origin, geometry and seed.
    return corner < 2 && x < creaseSize && y < creaseSize
      ? sample(x / creaseSize, y / creaseSize, Number(creaseLight), corner)
      : 0;
  };
}
