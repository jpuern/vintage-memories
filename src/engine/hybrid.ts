import { compileBlend } from "./blend-modes.ts";
import {
  clampUnit,
  type Effect,
  type EffectContext,
  lightness,
  type PixelEffect,
  smoothstep,
} from "./effects.ts";
import { compileSampler, type SurfacePlane } from "./hybrid-sampling.ts";

export function compileOverlay(
  effect: Extract<Effect, { kind: "surface-overlay" }>,
  context: EffectContext,
  plane: SurfacePlane,
): PixelEffect {
  const sample = compileSampler(
    plane,
    effect.placement,
    context,
    effect.creaseLight,
    effect.scale,
    effect.wear,
  );
  const blend = compileBlend(effect.mode);
  if (effect.placement === "surface") {
    return (pixel, u, v) => {
      const value = clampUnit((sample(u, v) - 0.5) * (effect.gain ?? 1) + 0.5);
      const coverage =
        effect.opacity *
        (0.37 + 0.63 * smoothstep(0.13, 0.78, lightness(pixel)));
      blend(pixel, value, value, value, coverage);
    };
  }
  const [red, green, blue] = effect.tint;
  return (pixel, u, v) => {
    const value = sample(u, v);
    if (value > 0)
      blend(
        pixel,
        red / 255,
        green / 255,
        blue / 255,
        value * effect.opacity * (effect.gain ?? 1),
      );
  };
}
