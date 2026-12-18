import type { Preset } from "../engine/effects.ts";
import { blendIntensity, compilePreset } from "../engine/pipeline.ts";
import { createHybridCache } from "../resources/hybrid/cache.ts";
import { drawPhoto, orientSize } from "./draw-photo.ts";
import { type ExportFormat, jpegBackground } from "./export-settings.ts";
import type { InspectedPhoto } from "./inspect-photo.ts";
import { applyPrintFrame } from "./print-frame.ts";

export interface ExportRequest {
  photo: InspectedPhoto;
  seed: number;
  preset: Preset;
  intensity: number;
  format: ExportFormat;
}

export type ExportStage = "processing" | "encoding";

export interface ExportSurface {
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  encode(format: ExportFormat): Promise<Blob>;
  release(): void;
}

type DecodedSource = {
  source: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  release(): void;
};

const bandPixels = 256 * 1024;

function pause(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export async function renderExport(
  request: ExportRequest,
  decode: () => Promise<DecodedSource>,
  createSurface: (width: number, height: number) => ExportSurface,
  report: (stage: ExportStage) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const { photo, seed, preset, intensity, format } = request;
  const frame = orientSize(
    { width: photo.width, height: photo.height },
    photo.orientation,
  );
  const cache = createHybridCache(signal);
  let surface: ExportSurface | undefined;
  try {
    const resources = intensity > 0 ? await cache.load(preset) : undefined;
    const decoded = await decode();
    try {
      signal?.throwIfAborted();
      surface = createSurface(frame.width, frame.height);
      drawPhoto(surface.context, photo, decoded, photo);
    } finally {
      decoded.release();
    }

    report("processing");
    const { context } = surface;
    if (intensity > 0) {
      const renderRows = compilePreset(preset, seed, frame, frame, resources);
      // Limit workspace by pixel count. The main-thread fallback yields more frequently.
      const rows = Math.max(
        1,
        Math.floor((signal ? 25_000 : bandPixels) / frame.width),
      );
      const filtered =
        intensity < 100
          ? new Uint8ClampedArray(
              Math.min(rows, frame.height) * frame.width * 4,
            )
          : undefined;

      for (let y = 0; y < frame.height; y += rows) {
        signal?.throwIfAborted();
        const band = context.getImageData(
          0,
          y,
          frame.width,
          Math.min(rows, frame.height - y),
        );
        const target = filtered?.subarray(0, band.data.length) ?? band.data;
        renderRows(band.data, target, y);
        if (filtered) {
          blendIntensity(band.data, target, band.data, intensity);
        }
        context.putImageData(band, 0, y);
        if (signal) {
          await pause();
        }
      }
    }

    signal?.throwIfAborted();
    applyPrintFrame(context, preset.frame, intensity);
    if (format === "image/jpeg") {
      // Composite after the preset so transparent regions become white without tinting the matte.
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = jpegBackground;
      context.fillRect(0, 0, frame.width, frame.height);
    }

    if (context.isContextLost?.()) {
      throw new Error("O Canvas de exportação perdeu seu contexto.");
    }
    report("encoding");
    const blob = await surface.encode(format);
    signal?.throwIfAborted();
    if (blob.size === 0 || blob.type !== format) {
      throw new Error("O navegador não gerou o formato solicitado.");
    }
    return blob;
  } finally {
    cache.clear();
    surface?.release();
  }
}
