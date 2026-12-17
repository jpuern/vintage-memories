import {
  clampUnit,
  lerp,
  lightness,
  type PixelEffect,
  smoothstep,
  type ToneParameters,
} from "./effects.ts";

export function toneLookup(parameters: ToneParameters): Float32Array {
  const size = 1024;
  const lookup = new Float32Array(size + 1);
  let segment = 0;

  for (let i = 0; i <= size; i++) {
    const input = i / size;
    while (
      segment + 1 < parameters.curve.length - 1 &&
      input > (parameters.curve[segment + 1]?.[0] ?? 1)
    ) {
      segment++;
    }

    const [left, low] = parameters.curve[segment] ?? [0, 0];
    const [right, high] = parameters.curve[segment + 1] ?? [1, 1];
    const curve = lerp(low, high, (input - left) / (right - left));
    const shadows = parameters.shadows * (1 - smoothstep(0, 0.58, curve));
    const highlights = parameters.highlights * smoothstep(0.48, 1, curve);
    const contrast = 0.5 + (curve - 0.5) * parameters.contrast;
    const faded = lerp(
      contrast + parameters.brightness + shadows + highlights,
      0.48,
      parameters.fade,
    );
    lookup[i] = (faded - input) * 255;
  }

  return lookup;
}

export function compileTone(parameters: ToneParameters): PixelEffect {
  const lookup = toneLookup(parameters);
  const { shadows, midtones, highlights } = parameters.grade;
  const warmth = parameters.temperature;
  const gradeLookup = Array.from({ length: 256 }, (_, index) => {
    const level = index / 255;
    const dark = 1 - smoothstep(0.08, 0.58, level);
    const light = smoothstep(0.42, 0.96, level);
    const mid = 1 - dark - light;
    return [
      shadows[0] * dark + midtones[0] * mid + highlights[0] * light,
      shadows[1] * dark + midtones[1] * mid + highlights[1] * light,
      shadows[2] * dark + midtones[2] * mid + highlights[2] * light,
    ] as const;
  });

  return (pixel) => {
    const level = clampUnit(lightness(pixel));
    const luminance = 255 * level;
    const tonalShift = lookup[Math.round(level * 1024)] ?? 0;
    const red = lerp(luminance, pixel[0], parameters.saturation) + tonalShift;
    const green = lerp(luminance, pixel[1], parameters.saturation) + tonalShift;
    const blue = lerp(luminance, pixel[2], parameters.saturation) + tonalShift;
    const grade = gradeLookup[Math.round(luminance)] ?? [0, 0, 0];
    // Luma-relative offsets keep the sepia component from blowing out highlights.
    const sepia = parameters.sepia * (0.35 + level * 0.65);
    pixel[0] = red + warmth * (7 + 13 * level) + sepia * 30 + grade[0];
    pixel[1] = green + warmth * (2 + 4 * level) + sepia * 7 + grade[1];
    pixel[2] = blue - warmth * (8 + 25 * level) - sepia * 40 + grade[2];
  };
}
