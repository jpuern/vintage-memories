import {
  type Effect,
  type EffectContext,
  lightness,
  type PixelEffect,
  smoothstep,
  tint,
} from "./effects.ts";
import { createField } from "./fields.ts";

export function compilePaper(
  effect: Extract<Effect, { kind: "paper" }>,
  context: EffectContext,
): PixelEffect {
  const fibers = createField(context.seed, effect.scale);
  const mottling = createField(context.seed ^ 0x889c, 17);
  return (pixel, u, v) => {
    const x = u * context.spanX;
    const y = v * context.spanY;
    const tone = 0.4 + 0.6 * smoothstep(0.05, 0.74, lightness(pixel));
    const texture =
      ((fibers(x, y) - 0.5) * 0.68 + (mottling(x, y) - 0.5) * 0.75) *
      effect.strength *
      tone;
    pixel[0] += texture;
    pixel[1] += texture * (1 + effect.warmth * 0.35);
    pixel[2] += texture * (1 + effect.warmth);
  };
}

export function compileBorders(
  effect: Extract<Effect, { kind: "borders" }>,
  context: EffectContext,
): PixelEffect {
  const ragged = createField(context.seed, 117);
  const chips = createField(context.seed ^ 0x29b, 38);

  return (pixel, u, v) => {
    const x = Math.min(u, 1 - u) * context.spanX;
    const y = Math.min(v, 1 - v) * context.spanY;
    const edge = Math.min(x, y);
    if (edge > effect.width * 2 + effect.cornerRadius) {
      return;
    }

    const radius = effect.cornerRadius;
    const corner =
      Math.hypot(Math.max(0, radius - x), Math.max(0, radius - y)) - radius;
    const distance = Math.min(edge, -corner);
    const roughness = ragged(u * context.spanX, v * context.spanY);
    const chipping = chips(u * context.spanX, v * context.spanY);
    const chipped = smoothstep(0.58, 0.94, chipping);
    const erodedWidth =
      effect.width * (0.3 + effect.erosion * (roughness * 0.65 + chipped));
    const fiber = 1 - smoothstep(erodedWidth * 0.34, erodedWidth, distance);
    const halo = 1 - smoothstep(erodedWidth, erodedWidth * 2.3, distance);
    pixel[0] *= 1 - halo * 0.12;
    pixel[1] *= 1 - halo * 0.16;
    pixel[2] *= 1 - halo * 0.2;
    tint(
      pixel,
      effect.tint,
      fiber * effect.opacity * (0.67 + roughness * 0.33),
    );
  };
}
