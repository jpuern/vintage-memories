import type { Frame } from "./effects.ts";
import { blendIntensity, compilePreset } from "./pipeline.ts";
import { vintageClassic } from "./vintage-classic.ts";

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
  let prepared = false;

  const prepare = (signal?: AbortSignal) => {
    signal?.throwIfAborted();
    const output = new Uint8ClampedArray(pixels.length);
    full = output;
    const renderRows = compilePreset(vintageClassic, seed, frame, original);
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
    render(intensity: number) {
      if (intensity > 0 && !prepared) {
        prepare()(0, frame.height);
        prepared = true;
      }
      return blend(intensity);
    },

    async renderCooperatively(intensity: number, signal: AbortSignal) {
      const pause = () =>
        new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (intensity > 0 && !prepared) {
        const renderRows = prepare(signal);
        // Limit work by pixel count so tall and wide photos both yield between rows.
        const rows = Math.max(1, Math.floor(21_000 / frame.width));
        for (let row = 0; row < frame.height; row += rows) {
          signal.throwIfAborted();
          renderRows(row, Math.min(row + rows, frame.height));
          await pause();
        }
        prepared = true;
      }
      signal.throwIfAborted();
      return blend(intensity);
    },
  };
}
