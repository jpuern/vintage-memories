import {
  clampUnit,
  type Effect,
  type EffectContext,
  lightness,
  type PixelEffect,
  smoothstep,
} from "./effects.ts";
import { createField } from "./fields.ts";
import { sampleSeededGrid } from "./sampling.ts";

export function compileGrain(
  effect: Extract<Effect, { kind: "grain" }>,
  context: EffectContext,
): PixelEffect {
  const { seed, spanX, spanY, samplingEdge } = context;
  const clusters = createField(seed, effect.scale / 8);
  const fineWeight = Math.min(1, samplingEdge / effect.scale);
  const greenWeight = effect.monochrome ? 1 : 0.97;
  const blueWeight = effect.monochrome ? 1 : 0.91;

  return (pixel, u, v) => {
    const x = u * spanX;
    const y = v * spanY;
    const cluster = clusters(x, y) - 0.5;
    const fine = sampleSeededGrid(seed ^ 0xad3, x, y, effect.scale) - 0.5;
    const mid = 1 - Math.abs(2 * clampUnit(lightness(pixel)) - 1);
    const amplitude = effect.strength * (0.38 + 0.62 * mid);
    const noise =
      (fine * fineWeight * (0.83 + cluster * effect.variation) +
        cluster * 0.36) *
      amplitude;
    pixel[0] += noise;
    pixel[1] += noise * greenWeight;
    pixel[2] += noise * blueWeight;
  };
}

export function compileVignette(
  effect: Extract<Effect, { kind: "vignette" }>,
): PixelEffect {
  return (pixel, u, v) => {
    const x = 2 * u - 1;
    const y = 2 * v - 1;
    const falloff =
      effect.strength * smoothstep(effect.start ** 2, 2, x * x + y * y);
    pixel[0] *= 1 - falloff;
    pixel[1] *= 1 - falloff * (1 + effect.warmBias * 0.36);
    pixel[2] *= 1 - falloff * (1 + effect.warmBias);
  };
}
