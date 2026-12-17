import {
  clampUnit,
  type Effect,
  type EffectContext,
  lightness,
  type PixelEffect,
  type Rgb,
  smoothstep,
  tint,
} from "./effects.ts";
import { createField, randomSequence } from "./fields.ts";

export function compileFibers(
  effect: Extract<Effect, { kind: "fibers" }>,
  { seed, spanX, spanY, samplingEdge }: EffectContext,
): PixelEffect {
  const fine = createField(seed, effect.scale);
  const relief = createField(seed ^ 0x559ab9, 73);
  const fineWeight = Math.min(1, samplingEdge / (effect.scale * 1.5));
  return (pixel, u, v) => {
    const x = u * spanX;
    const y = v * spanY;
    // The two fields have different frequencies and aspect ratios.
    const fiber = fine(x, y * 0.73) - 0.5;
    const surface = relief(x * 0.81, y) - 0.5;
    const amount =
      (fiber * fineWeight * 0.79 + surface * 0.21) *
      effect.strength *
      (0.23 + 0.77 * smoothstep(0.15, 0.84, lightness(pixel)));
    pixel[0] += amount;
    pixel[1] += amount * 0.98;
    pixel[2] += amount * 0.91;
  };
}

const laneSteps = 512;
const creaseShadow: Rgb = [102, 71, 52];

export function compilePrintWear(
  effect: Extract<Effect, { kind: "print-wear" }>,
  { seed, spanX, spanY, samplingEdge }: EffectContext,
): PixelEffect {
  const random = randomSequence(seed);
  const short = Math.min(spanX, spanY);
  const width = effect.width * short;
  const radius = effect.cornerRadius * short;
  const halfPixel = 0.46 / samplingEdge;

  // Gaps and short seeded abrasions interrupt the thin straight edges.
  const lanes = Array.from({ length: 4 }, () => {
    const lane = new Float32Array(laneSteps + 1);
    for (let patch = 0; patch < effect.chips; patch++) {
      const center = Math.floor(random() * laneSteps);
      const extent = 2 + Math.floor(random() ** 2 * 34);
      const strength = 0.26 + random() * 0.74;
      for (
        let i = Math.max(0, center - extent);
        i <= Math.min(laneSteps, center + extent);
        i++
      ) {
        const peak = 1 - Math.abs(center - i) / extent;
        lane[i] = Math.max(
          lane[i] ?? 0,
          peak * strength * (0.47 + random() * 0.53),
        );
      }
    }
    return lane;
  });

  const strongest = Math.floor(random() * 4);
  const corners = Array.from({ length: 4 }, (_, index) => ({
    strength: index === strongest ? 1 : 0.18 + random() * 0.61,
    runX: (0.049 + random() * 0.078) * short,
    runY: (0.044 + random() * 0.066) * short,
    bend: (random() - 0.5) * 0.11,
    hasFold:
      index === strongest ||
      (effect.folds > 0.65 && index === (strongest + 3) % 4),
  }));

  return (pixel, u, v) => {
    const x = Math.min(u, 1 - u) * spanX;
    const y = Math.min(v, 1 - v) * spanY;
    const distance = Math.min(x, y);
    if (
      distance >
      Math.max(width + halfPixel, effect.folds > 0 ? short * 0.071 : radius)
    ) {
      return;
    }

    const right = u >= 0.5;
    const bottom = v >= 0.5;
    const lane = lanes[x < y ? Number(right) : 2 + Number(bottom)];
    const along = (x < y ? v : u) * laneSteps;
    const index = Math.floor(along);
    const noise = lane?.[index] ?? 0;
    const nextNoise = lane?.[index + 1] ?? noise;
    const chip = noise + (nextNoise - noise) * (along - index);
    const depth = width * chip;
    let exposed =
      chip *
      (depth / (depth + halfPixel)) *
      (1 - smoothstep(depth * 0.45, depth + halfPixel, distance));

    const corner = corners[Number(right) + 2 * Number(bottom)];
    if (
      corner &&
      x < Math.max(radius, corner.runX) &&
      y < Math.max(radius, corner.runY)
    ) {
      if (x < radius && y < radius) {
        const arc = Math.hypot(radius - x, radius - y) - radius;
        const wear = Math.max(halfPixel, radius * (0.085 + 0.26 * chip));
        exposed = Math.max(
          exposed,
          corner.strength *
            smoothstep(-wear, wear * 0.12, arc) *
            (0.44 + 0.56 * chip),
        );
      }
      if (corner.hasFold && effect.folds > 0) {
        const alongFold = x / corner.runX;
        const line =
          alongFold +
          y / corner.runY -
          1 +
          corner.bend * (1 - Math.abs(2 * alongFold - 1));
        const measure = line * Math.min(corner.runX, corner.runY) * 0.72;
        const thickness = 0.00069 * short;
        const coverage = thickness + halfPixel;
        const taper =
          smoothstep(0, 0.16, alongFold) * (1 - smoothstep(0.79, 1, alongFold));
        const dark =
          1 -
          smoothstep(0, coverage * 2.6, Math.abs(measure + coverage * 1.85));
        tint(pixel, creaseShadow, dark * taper * effect.folds * 0.17);
        const fiber = 1 - smoothstep(0, coverage, Math.abs(measure));
        exposed = Math.max(
          exposed,
          (fiber * taper * effect.folds * thickness) / coverage,
        );
      }
    }
    if (exposed > 0) {
      tint(pixel, effect.tint, clampUnit(exposed * effect.opacity));
    }
  };
}
