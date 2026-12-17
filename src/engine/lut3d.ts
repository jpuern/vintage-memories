import { clampUnit, lerp, type PixelEffect, type Rgb } from "./effects.ts";

export type Interpolation = "trilinear" | "tetrahedral";
export interface Lut3D {
  size: number;
  values: Uint16Array;
}

// Binary RGB16 LE, with red varying fastest, then green, then blue.
export function readLut(buffer: ArrayBuffer, size: number): Lut3D {
  if (
    !Number.isInteger(size) ||
    size < 2 ||
    size > 65 ||
    buffer.byteLength !== 6 * size ** 3
  ) {
    throw new RangeError("LUT 3D com dimensões ou comprimento inválido.");
  }
  const view = new DataView(buffer);
  const values = new Uint16Array(size ** 3 * 3);
  for (let i = 0; i < values.length; i++)
    values[i] = view.getUint16(i * 2, true);
  return { size, values };
}

export function compileLut(
  { size, values }: Lut3D,
  interpolation: Interpolation,
): PixelEffect {
  const edge = size - 1;
  const step = [3, size * 3, size * size * 3] as const;
  // Inputs are sRGB codes after the existing Canvas color conversion.
  const positions = Array.from({ length: 256 }, (_, i) => {
    const value = (i * edge) / 255;
    const cell = Math.min(edge - 1, Math.floor(value));
    return { cell, fraction: value - cell };
  });
  const input = (value: number) => {
    const cached = positions[value];
    if (cached) return cached;
    const index = clampUnit(value / 255) * edge;
    const cell = Math.min(edge - 1, Math.floor(index));
    return { cell, fraction: index - cell };
  };
  const scaling = 255 / 65535;
  const at = (offset: number) => values[offset] ?? 0;

  return (pixel: Rgb) => {
    const r = input(pixel[0]);
    const g = input(pixel[1]);
    const b = input(pixel[2]);
    const base = r.cell * step[0] + g.cell * step[1] + b.cell * step[2];
    const x = r.fraction;
    const y = g.fraction;
    const z = b.fraction;
    if (interpolation === "trilinear") {
      for (const channel of [0, 1, 2] as const) {
        const i = base + channel;
        const low = lerp(
          lerp(at(i), at(i + step[0]), x),
          lerp(at(i + step[1]), at(i + step[0] + step[1]), x),
          y,
        );
        const high = lerp(
          lerp(at(i + step[2]), at(i + step[2] + step[0]), x),
          lerp(
            at(i + step[2] + step[1]),
            at(i + step[2] + step[1] + step[0]),
            x,
          ),
          y,
        );
        pixel[channel] = lerp(low, high, z) * scaling;
      }
      return;
    }

    // Rank the fractional coordinates and follow the corresponding tetrahedron.
    let first: number = step[0],
      second = step[1],
      high = x,
      middle = y,
      low = z;
    if (x >= y) {
      if (y < z) {
        if (x >= z) {
          second = step[2];
          middle = z;
          low = y;
        } else {
          first = step[2];
          second = step[0];
          high = z;
          middle = x;
          low = y;
        }
      }
    } else {
      first = step[1];
      second = step[0];
      high = y;
      middle = x;
      if (x < z) {
        if (y >= z) {
          second = step[2];
          middle = z;
          low = x;
        } else {
          first = step[2];
          second = step[1];
          high = z;
          middle = y;
          low = x;
        }
      }
    }
    const last = base + step[0] + step[1] + step[2];
    for (const channel of [0, 1, 2] as const) {
      pixel[channel] =
        (at(base + channel) * (1 - high) +
          at(base + first + channel) * (high - middle) +
          at(base + first + second + channel) * (middle - low) +
          at(last + channel) * low) *
        scaling;
    }
  };
}
