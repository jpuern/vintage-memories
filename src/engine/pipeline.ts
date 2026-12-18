import type { HybridResources } from "../resources/hybrid/cache.ts";
import { compileTone } from "./color.ts";
import {
  type Effect,
  type EffectContext,
  type Frame,
  lerp,
  type PixelEffect,
  type Preset,
  type Rgb,
} from "./effects.ts";
import { effectSeed } from "./fields.ts";
import { compileGrain, compileVignette } from "./film.ts";
import { compileOverlay } from "./hybrid.ts";
import { compileLut } from "./lut3d.ts";
import { compileMarks } from "./marks.ts";
import { compileBorders, compilePaper } from "./paper.ts";
import { compileFibers, compilePrintWear } from "./print-surface.ts";
import { normalizedPixelCenter } from "./sampling.ts";
import { compileSplitTone } from "./split-tone.ts";

function compileEffect(
  effect: Effect,
  context: EffectContext,
  resources?: HybridResources,
): PixelEffect {
  switch (effect.kind) {
    case "lut3d": {
      const resource = resources?.[effect.resource];
      if (!resource || !("values" in resource))
        throw new Error("LUT híbrida ausente.");
      return compileLut(resource, effect.interpolation);
    }
    case "surface-overlay": {
      const resource = resources?.[effect.resource];
      if (!resource || !("data" in resource))
        throw new Error("Máscara híbrida ausente.");
      return compileOverlay(effect, context, resource);
    }
    case "tone":
      return compileTone(effect);
    case "monochrome": {
      const [r, g, b] = effect.channels;
      return (pixel) => {
        const gray = r * pixel[0] + g * pixel[1] + b * pixel[2];
        pixel[0] = gray;
        pixel[1] = gray;
        pixel[2] = gray;
      };
    }
    case "split-tone":
      return compileSplitTone(effect);
    case "fibers":
      return compileFibers(effect, context);
    case "print-wear":
      return compilePrintWear(effect, context);
    case "grain":
      return compileGrain(effect, context);
    case "vignette":
      return compileVignette(effect);
    case "paper":
      return compilePaper(effect, context);
    case "dust":
    case "scratches":
    case "stains":
      return compileMarks(effect.kind, effect, context);
    case "borders":
      return compileBorders(effect, context);
  }
}

export function compilePreset(
  preset: Preset,
  seed: number,
  frame: Frame,
  original: Frame = frame,
  resources?: HybridResources,
) {
  const longest = Math.max(original.width, original.height);
  const { width, height } = frame;
  if (
    ![width, height, original.width, original.height].every(
      (value) => Number.isSafeInteger(value) && value > 0,
    )
  ) {
    throw new RangeError("Dimensões inválidas para processar a foto.");
  }
  const operations = preset.effects.map((effect) =>
    compileEffect(
      effect,
      {
        seed: effectSeed(
          effectSeed(
            seed,
            preset.patternFamily ?? `${preset.id}:${preset.version}`,
          ),
          effect.kind,
        ),
        spanX: original.width / longest,
        spanY: original.height / longest,
        samplingEdge: Math.max(width, height),
      },
      resources,
    ),
  );

  const columns = Float64Array.from({ length: width }, (_, column) =>
    normalizedPixelCenter(column, width),
  );
  const stride = width * 4;

  return function renderRows(
    source: Uint8ClampedArray,
    target: Uint8ClampedArray,
    firstRow = 0,
  ): void {
    const rows = source.length / stride;
    if (
      source.length !== target.length ||
      !Number.isInteger(rows) ||
      !Number.isInteger(firstRow) ||
      firstRow < 0 ||
      firstRow + rows > height
    ) {
      throw new RangeError("A faixa de pixels não corresponde às dimensões.");
    }

    const pixel: Rgb = [0, 0, 0];
    for (let row = 0; row < rows; row++) {
      const v = normalizedPixelCenter(firstRow + row, height);
      let index = row * stride;
      for (const u of columns) {
        pixel[0] = source[index] ?? 0;
        pixel[1] = source[index + 1] ?? 0;
        pixel[2] = source[index + 2] ?? 0;
        const alpha = source[index + 3] ?? 0;
        if (alpha !== 0) {
          for (const operation of operations) {
            operation(pixel, u, v);
          }
        }
        target[index++] = pixel[0];
        target[index++] = pixel[1];
        target[index++] = pixel[2];
        target[index++] = alpha;
      }
    }
  };
}

export function blendIntensity(
  source: Uint8ClampedArray,
  filtered: Uint8ClampedArray,
  target: Uint8ClampedArray,
  percentage: number,
): void {
  if (
    source.length !== filtered.length ||
    source.length !== target.length ||
    source.length % 4 !== 0
  ) {
    throw new RangeError(
      "Os buffers de intensidade precisam ter as mesmas dimensões RGBA.",
    );
  }
  if (percentage <= 0 || percentage >= 100) {
    target.set(percentage <= 0 ? source : filtered);
    return;
  }

  const amount = percentage / 100;
  for (let index = 0; index < source.length; index += 4) {
    target[index] = lerp(source[index] ?? 0, filtered[index] ?? 0, amount);
    target[index + 1] = lerp(
      source[index + 1] ?? 0,
      filtered[index + 1] ?? 0,
      amount,
    );
    target[index + 2] = lerp(
      source[index + 2] ?? 0,
      filtered[index + 2] ?? 0,
      amount,
    );
    target[index + 3] = source[index + 3] ?? 0;
  }
}
