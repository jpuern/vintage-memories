import type { ExportWorkerMessage } from "../worker/export.worker";
import {
  type ExportRequest,
  type ExportStage,
  type ExportSurface,
  renderExport,
} from "./export-pixels";
import { jpegQuality } from "./export-settings";
import { decodePhoto, releasePreview } from "./preview";

function htmlSurface(width: number, height: number): ExportSurface {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const release = () => releasePreview(canvas);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    release();
    throw new Error("Canvas de exportação indisponível.");
  }

  return {
    context,
    encode: (type) =>
      new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) =>
            blob
              ? resolve(blob)
              : reject(new Error("Codificação indisponível.")),
          type,
          jpegQuality,
        );
      }),
    release,
  };
}

function exportInWorker(
  request: ExportRequest,
  signal: AbortSignal,
  report: (stage: ExportStage) => void,
): Promise<Blob | undefined> {
  return new Promise((resolve, reject) => {
    if (typeof Worker !== "function") {
      resolve(undefined);
      return;
    }

    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../worker/export.worker.ts", import.meta.url),
        { type: "module" },
      );
    } catch {
      resolve(undefined);
      return;
    }

    let started = false;
    const abort = () => {
      close();
      reject(signal.reason);
    };
    const close = () => {
      signal.removeEventListener("abort", abort);
      worker.terminate();
    };

    const failed = () => {
      close();
      if (started) {
        reject(new Error("O navegador não concluiu a exportação."));
      } else {
        resolve(undefined);
      }
    };

    worker.onmessage = ({ data }: MessageEvent<ExportWorkerMessage>) => {
      switch (data.kind) {
        case "ready":
          started = true;
          try {
            worker.postMessage(request);
          } catch {
            failed();
          }
          break;
        case "progress":
          report(data.stage);
          break;
        case "complete":
          close();
          resolve(data.blob);
          break;
        case "unsupported":
        case "error":
          failed();
          break;
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      failed();
    };
    worker.onmessageerror = failed;
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function exportPhoto(
  request: ExportRequest,
  signal: AbortSignal,
  report: (stage: ExportStage) => void,
): Promise<Blob> {
  signal.throwIfAborted();
  const fromWorker = await exportInWorker(request, signal, report);
  signal.throwIfAborted();
  return (
    fromWorker ??
    renderExport(
      request,
      () => decodePhoto(request.photo),
      htmlSurface,
      report,
      signal,
    )
  );
}
