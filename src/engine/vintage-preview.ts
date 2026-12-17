import type { HybridResources } from "../resources/hybrid/cache.ts";
import type { Frame, Preset } from "./effects.ts";
import { blendIntensity, compilePreset } from "./pipeline.ts";

export interface PreviewSource {
  pixels: Uint8ClampedArray<ArrayBuffer>;
  frame: Frame;
  original: Frame;
  seed: number;
}

export function createVintageSession({
  pixels,
  frame,
  original,
  seed,
}: PreviewSource) {
  let full: Uint8ClampedArray<ArrayBuffer> | undefined;
  let prepared: string | undefined;
  const identity = (preset: Preset) =>
    `${preset.id}:${preset.version}:${preset.configurationKey ?? ""}`;

  const prepare = (
    preset: Preset,
    resources?: HybridResources,
    signal?: AbortSignal,
  ) => {
    signal?.throwIfAborted();
    const output = new Uint8ClampedArray(pixels.length);
    prepared = undefined;
    full = output;
    const renderRows = compilePreset(preset, seed, frame, original, resources);
    const stride = frame.width * 4;
    return (first: number, end: number) =>
      renderRows(
        pixels.subarray(first * stride, end * stride),
        output.subarray(first * stride, end * stride),
        first,
      );
  };

  const blend = (intensity: number): Uint8ClampedArray<ArrayBuffer> => {
    const result = new Uint8ClampedArray(pixels.length);
    blendIntensity(pixels, full ?? pixels, result, intensity);
    return result;
  };

  return {
    needsPreparation(intensity: number, preset: Preset) {
      return intensity > 0 && prepared !== identity(preset);
    },

    render(intensity: number, preset: Preset, resources?: HybridResources) {
      if (intensity > 0 && prepared !== identity(preset)) {
        prepare(preset, resources)(0, frame.height);
        prepared = identity(preset);
      }
      return blend(intensity);
    },

    async renderCooperatively(
      intensity: number,
      preset: Preset,
      signal: AbortSignal,
      resources?: HybridResources,
    ) {
      const pause = () =>
        new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (intensity > 0 && prepared !== identity(preset)) {
        const renderRows = prepare(preset, resources, signal);
        // Limit work by pixel count so tall and wide photos both yield between rows.
        const rows = Math.max(1, Math.floor(21_000 / frame.width));
        for (let row = 0; row < frame.height; row += rows) {
          signal.throwIfAborted();
          renderRows(row, Math.min(row + rows, frame.height));
          await pause();
        }
        prepared = identity(preset);
      }
      signal.throwIfAborted();
      return blend(intensity);
    },
  };
}
