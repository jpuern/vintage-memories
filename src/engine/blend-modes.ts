import { clampUnit, lerp, type Rgb } from "./effects.ts";

export type BlendMode =
  "soft-light" | "multiply" | "screen" | "overlay" | "normal";
type ChannelBlend = (backdrop: number, source: number) => number;
const modes: Record<BlendMode, ChannelBlend> = {
  normal: (_, source) => source,
  multiply: (base, source) => base * source,
  screen: (base, source) => base + source - base * source,
  overlay: (base, source) =>
    base <= 0.5 ? 2 * base * source : 1 - 2 * (1 - base) * (1 - source),
  "soft-light": (base, source) => {
    if (source <= 0.5) return base - (1 - 2 * source) * base * (1 - base);
    const curve =
      base <= 0.25 ? ((16 * base - 12) * base + 4) * base : Math.sqrt(base);
    return base + (2 * source - 1) * (curve - base);
  },
};

export function compileBlend(mode: BlendMode) {
  const blend = modes[mode];
  return (
    pixel: Rgb,
    red: number,
    green: number,
    blue: number,
    alpha: number,
  ) => {
    const amount = clampUnit(alpha);
    if (amount <= 0) return;
    pixel[0] = lerp(
      pixel[0],
      255 * blend(clampUnit(pixel[0] / 255), red),
      amount,
    );
    pixel[1] = lerp(
      pixel[1],
      255 * blend(clampUnit(pixel[1] / 255), green),
      amount,
    );
    pixel[2] = lerp(
      pixel[2],
      255 * blend(clampUnit(pixel[2] / 255), blue),
      amount,
    );
  };
}
