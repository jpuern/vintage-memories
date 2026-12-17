import {
  clampUnit,
  type EffectContext,
  lerp,
  type MarkParameters,
  type PixelEffect,
  smoothstep,
  tint,
} from "./effects.ts";
import { randomSequence } from "./fields.ts";

interface Mark {
  x: number;
  y: number;
  dx: number;
  dy: number;
  lengthSquared: number;
  radius: number;
  opacity: number;
  dark: boolean;
}

const tiles = 16;

function tile(coordinate: number, span: number): number {
  return Math.min(tiles - 1, Math.floor(clampUnit(coordinate / span) * tiles));
}

export function compileMarks(
  kind: "dust" | "scratches" | "stains",
  effect: MarkParameters,
  { seed, spanX, spanY, samplingEdge }: EffectContext,
): PixelEffect {
  const random = randomSequence(seed);
  const grid = Array.from({ length: tiles * tiles }, () => [] as Mark[]);
  const footprint = 0.48 / samplingEdge;
  const soft = kind === "stains";

  for (let index = 0; index < effect.count; index++) {
    let u = random();
    let v = random();
    if (random() < effect.edgeBias) {
      const distance = 0.008 + random() ** 2 * (soft ? 0.26 : 0.14);
      switch (Math.floor(random() * 4)) {
        case 0:
          u = distance;
          break;
        case 1:
          u = 1 - distance;
          break;
        case 2:
          v = distance;
          break;
        default:
          v = 1 - distance;
      }
    }

    const angle = random() * 1.8 - 0.9 + ((index % 2) * Math.PI) / 2;
    const length = lerp(...effect.length, random());
    const radius = lerp(...effect.radius, random());
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    const mark = {
      x: u * spanX,
      y: v * spanY,
      dx,
      dy,
      lengthSquared: dx * dx + dy * dy,
      radius,
      opacity: effect.opacity * (0.37 + random() * 0.63),
      dark: kind === "dust" && random() < 0.36,
    };

    const reach = radius + footprint;
    const left = tile(mark.x + Math.min(0, dx) - reach, spanX);
    const right = tile(mark.x + Math.max(0, dx) + reach, spanX);
    const top = tile(mark.y + Math.min(0, dy) - reach, spanY);
    const bottom = tile(mark.y + Math.max(0, dy) + reach, spanY);
    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        grid[row * tiles + column]?.push(mark);
      }
    }
  }

  const shadow: [number, number, number] = [56, 35, 22];
  return (pixel, u, v) => {
    const x = u * spanX;
    const y = v * spanY;
    const marks = grid[tile(y, spanY) * tiles + tile(x, spanX)];
    if (!marks?.length) {
      return;
    }

    for (const mark of marks) {
      const rx = x - mark.x;
      const ry = y - mark.y;
      const along =
        mark.lengthSquared > 0
          ? clampUnit((rx * mark.dx + ry * mark.dy) / mark.lengthSquared)
          : 0.5;
      const distanceX = rx - along * mark.dx;
      const distanceY = ry - along * mark.dy;
      const tapered =
        mark.radius * (0.52 + 0.48 * (1 - Math.abs(2 * along - 1)));
      const coverage = tapered + footprint;
      const distanceSquared = distanceX * distanceX + distanceY * distanceY;
      if (distanceSquared >= coverage * coverage) {
        continue;
      }

      const profile =
        1 -
        smoothstep(soft ? 0 : 0.09, 1, distanceSquared / (coverage * coverage));
      const opacity = (mark.opacity * profile * tapered) / coverage;
      tint(pixel, mark.dark ? shadow : effect.tint, opacity);
    }
  };
}
