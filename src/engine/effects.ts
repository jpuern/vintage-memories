import type {
  HybridPack,
  LutId,
  PlaneId,
} from "../resources/hybrid/manifest.ts";
import type { BlendMode } from "./blend-modes.ts";
import type { Placement, WearShape } from "./hybrid-sampling.ts";
import type { Interpolation } from "./lut3d.ts";
import type { SplitToneParameters } from "./split-tone.ts";

export type Rgb = [number, number, number];
export type PixelEffect = (pixel: Rgb, u: number, v: number) => void;

export interface Frame {
  width: number;
  height: number;
}

export interface PrintFrame {
  side: number;
  top: number;
  bottom: number;
  color: string;
}

export interface EffectContext {
  seed: number;
  spanX: number;
  spanY: number;
  samplingEdge: number;
}

export interface ToneParameters {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  sepia: number;
  fade: number;
  shadows: number;
  highlights: number;
  curve: readonly (readonly [input: number, output: number])[];
  grade: { shadows: Rgb; midtones: Rgb; highlights: Rgb };
}

export interface MarkParameters {
  count: number;
  radius: readonly [number, number];
  length: readonly [number, number];
  edgeBias: number;
  opacity: number;
  tint: Rgb;
}

export type Effect =
  | { kind: "lut3d"; resource: LutId; interpolation: Interpolation }
  | {
      kind: "surface-overlay";
      resource: PlaneId;
      placement: Placement;
      mode: BlendMode;
      tint: Rgb;
      opacity: number;
      gain?: number;
      scale?: number;
      wear?: WearShape;
      creaseLight?: boolean;
    }
  | ({ kind: "tone" } & ToneParameters)
  | ({ kind: "split-tone" } & SplitToneParameters)
  | { kind: "monochrome"; channels: Rgb }
  | { kind: "fibers"; strength: number; scale: number }
  | {
      kind: "print-wear";
      width: number;
      cornerRadius: number;
      chips: number;
      opacity: number;
      folds: number;
      tint: Rgb;
    }
  | {
      kind: "grain";
      strength: number;
      scale: number;
      variation: number;
      monochrome?: boolean;
    }
  | { kind: "vignette"; start: number; strength: number; warmBias: number }
  | { kind: "paper"; strength: number; scale: number; warmth: number }
  | ({ kind: "dust" | "scratches" | "stains" } & MarkParameters)
  | {
      kind: "borders";
      width: number;
      cornerRadius: number;
      erosion: number;
      opacity: number;
      tint: Rgb;
    };

export interface Preset {
  hybridPack?: HybridPack;
  id: string;
  name: string;
  description: string;
  version: number;
  patternFamily?: string;
  configurationKey?: string;
  exportTag?: string;
  frame?: PrintFrame;
  intensity: { min: number; max: number; default: number; step: number };
  effects: readonly Effect[];
}

export function lerp(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

export function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(low: number, high: number, value: number): number {
  const x = clampUnit((value - low) / (high - low));
  return x * x * (3 - 2 * x);
}

export function lightness([red, green, blue]: Rgb): number {
  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
}

export function tint(pixel: Rgb, color: Rgb, opacity: number): void {
  pixel[0] = lerp(pixel[0], color[0], opacity);
  pixel[1] = lerp(pixel[1], color[1], opacity);
  pixel[2] = lerp(pixel[2], color[2], opacity);
}
