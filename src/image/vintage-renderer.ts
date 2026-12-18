import type { Preset } from "../engine/effects";
import {
  createVintageSession,
  type PreviewSource,
} from "../engine/vintage-preview";
import { createHybridCache } from "../resources/hybrid/cache";
import { authoredHybridPack } from "../resources/hybrid/manifest";
import type { WorkerRequest, WorkerResult } from "../worker/vintage.worker";
import type { ImportedPhoto } from "./preview";

export function createVintageRenderer(
  photo: Pick<ImportedPhoto, "canvas" | "seed" | "originalSize">,
  job: "render" | "thumbnail" = "render",
) {
  const cancellation = new AbortController();
  const { canvas } = photo;
  const frame = { width: canvas.width, height: canvas.height };
  let worker: Worker | undefined;
  let waiting:
    | {
        resolve(result: Uint8ClampedArray<ArrayBuffer>): void;
        reject(error: unknown): void;
      }
    | undefined;
  const resources = createHybridCache(cancellation.signal);
  let fallback: ReturnType<typeof createVintageSession> | undefined;

  function readSource(): PreviewSource {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("A foto não está disponível para processamento.");
    }
    return {
      pixels: context.getImageData(0, 0, frame.width, frame.height).data,
      frame,
      original: photo.originalSize,
      seed: photo.seed,
    };
  }

  function closeWorker(error: unknown): void {
    worker?.terminate();
    worker = undefined;
    waiting?.reject(error);
    waiting = undefined;
  }

  if (typeof Worker === "function") {
    try {
      worker = new Worker(
        new URL("../worker/vintage.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = ({ data }: MessageEvent<WorkerResult>) => {
        if ("error" in data) {
          closeWorker(new Error("O worker não processou a prévia."));
        } else {
          waiting?.resolve(data.pixels);
          waiting = undefined;
        }
      };
      worker.onerror = (event) => {
        event.preventDefault();
        closeWorker(new Error("O worker não pôde ser iniciado."));
      };
      worker.onmessageerror = () =>
        closeWorker(new Error("A prévia recebida do worker é inválida."));
      const source = readSource();
      worker.postMessage({ kind: "source", source } satisfies WorkerRequest, [
        source.pixels.buffer,
      ]);
    } catch (error) {
      closeWorker(error);
    }
  }

  return {
    async render(intensity: number, preset: Preset): Promise<ImageData> {
      cancellation.signal.throwIfAborted();
      let pixels: Uint8ClampedArray<ArrayBuffer> | undefined;
      const active = worker;
      if (active) {
        try {
          pixels = await new Promise((resolve, reject) => {
            waiting = { resolve, reject };
            active.postMessage({
              kind: job,
              intensity,
              preset,
            } satisfies WorkerRequest);
          });
        } catch (error) {
          closeWorker(error);
          cancellation.signal.throwIfAborted();
        }
      }
      if (!pixels) {
        fallback ??= createVintageSession(readSource());
        try {
          const loaded = fallback.needsPreparation(intensity, preset)
            ? await resources.load(preset)
            : undefined;
          pixels = await fallback.renderCooperatively(
            intensity,
            preset,
            cancellation.signal,
            loaded,
          );
        } finally {
          if (
            preset.hybridPack === authoredHybridPack &&
            !preset.configurationKey
          )
            resources.clear();
        }
      }
      return new ImageData(pixels, frame.width, frame.height);
    },

    dispose(): void {
      cancellation.abort();
      closeWorker(cancellation.signal.reason);
      resources.clear();
      fallback = undefined;
    },
  };
}
