import { toneLookup } from "./color.ts";
import {
  clampUnit,
  lerp,
  lightness,
  type PixelEffect,
  type Rgb,
  smoothstep,
  type ToneParameters,
} from "./effects.ts";

export interface SplitToneParameters extends ToneParameters {
  chromaProtection: number;
  greenCorrection: number;
}

export function compileSplitTone(effect: SplitToneParameters): PixelEffect {
  const tones = toneLookup(effect);
  const shifts = Array.from({ length: 256 }, (_, i): Rgb => {
    const level = i / 255;
    const dark = 1 - smoothstep(0.05, 0.58, level);
    const light = smoothstep(0.47, 0.96, level);
    const mid = 1 - dark - light;
    const { shadows, midtones, highlights } = effect.grade;
    const sepia = effect.sepia * (0.4 + level * 0.6);
    return [
      dark * shadows[0] +
        mid * midtones[0] +
        light * highlights[0] +
        9 * effect.temperature +
        18 * sepia,
      dark * shadows[1] + mid * midtones[1] + light * highlights[1] + 2 * sepia,
      dark * shadows[2] +
        mid * midtones[2] +
        light * highlights[2] -
        7 * effect.temperature -
        22 * sepia,
    ];
  });

  return (pixel) => {
    const [r, g, b] = pixel;
    const level = clampUnit(lightness(pixel));
    const luma = level * 255;
    const shift = tones[Math.round(level * 1024)] ?? 0;
    const grade = shifts[Math.round(luma)];
    if (!grade) {
      return;
    }
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const mix = 1 - effect.chromaProtection * smoothstep(11, 92, chroma);
    const excessGreen = Math.min(28, Math.max(0, g - Math.max(r, b)));
    pixel[0] = lerp(luma, r, effect.saturation) + shift + grade[0] * mix;
    pixel[1] =
      lerp(luma, g, effect.saturation) +
      shift +
      grade[1] * mix -
      excessGreen * effect.greenCorrection;
    pixel[2] = lerp(luma, b, effect.saturation) + shift + grade[2] * mix;
  };
}
