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
  film?: {
    channelMix?: readonly [Rgb, Rgb, Rgb];
    shadowDesaturation: number;
    highlightDesaturation: number;
    chromaCompression: number;
    warmProtection: number;
  };
}

export function compileSplitTone(effect: SplitToneParameters): PixelEffect {
  const tones = toneLookup(effect);
  const film = effect.film;
  const matrix = film?.channelMix;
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
    let [r, g, b] = pixel;
    const level = clampUnit(lightness(pixel));
    const luma = level * 255;
    const shift = tones[Math.round(level * 1024)] ?? 0;
    const grade = shifts[Math.round(luma)];
    if (!grade) {
      return;
    }
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    let mix = 1 - effect.chromaProtection * smoothstep(11, 92, chroma);
    let saturation = effect.saturation;
    const excessGreen = Math.min(28, Math.max(0, g - Math.max(r, b)));
    if (film) {
      saturation *=
        (1 - film.chromaCompression * smoothstep(44, 175, chroma)) *
        (1 -
          film.shadowDesaturation * (1 - smoothstep(0.03, 0.42, level)) -
          film.highlightDesaturation * smoothstep(0.63, 1, level));

      // Protect moderately chromatic warm hues using only the input RGB.
      const warmth = r - b;
      const hue = (g - b) / Math.max(1, warmth);
      const warm =
        film.warmProtection *
        smoothstep(7, 31, warmth) *
        smoothstep(0.13, 0.33, hue) *
        (1 - smoothstep(0.65, 0.87, hue)) *
        (1 - smoothstep(80, 153, chroma));
      saturation = lerp(saturation, Math.max(saturation, 0.97), warm);
      mix *=
        (1 - warm) *
        (0.3 + 0.7 * smoothstep(0.01, 0.19, level)) *
        (1 - 0.26 * smoothstep(0.87, 1, level));

      if (matrix) {
        const [red, green, blue] = matrix;
        const rr = red[0] * r + red[1] * g + red[2] * b;
        const gg = green[0] * r + green[1] * g + green[2] * b;
        const bb = blue[0] * r + blue[1] * g + blue[2] * b;
        // Keep the tone curve independent from cross-channel color response.
        const correction = luma - (0.2126 * rr + 0.7152 * gg + 0.0722 * bb);
        r = lerp(rr + correction, r, warm);
        g = lerp(gg + correction, g, warm);
        b = lerp(bb + correction, b, warm);
      }
    }
    pixel[0] = lerp(luma, r, saturation) + shift + grade[0] * mix;
    pixel[1] =
      lerp(luma, g, saturation) +
      shift +
      grade[1] * mix -
      excessGreen * effect.greenCorrection;
    pixel[2] = lerp(luma, b, saturation) + shift + grade[2] * mix;
  };
}
