import {
  type ExportRequest,
  type ExportStage,
  type ExportSurface,
  renderExport,
} from "../image/export-pixels.ts";
import { jpegQuality } from "../image/export-settings.ts";

export type ExportWorkerMessage =
  | { kind: "ready" | "unsupported" | "error" }
  | { kind: "progress"; stage: ExportStage }
  | { kind: "complete"; blob: Blob };

const port = self as unknown as {
  onmessage: ((event: MessageEvent<ExportRequest>) => void) | null;
  postMessage(message: ExportWorkerMessage): void;
};

function offscreenSurface(width: number, height: number): ExportSurface {
  const canvas = new OffscreenCanvas(width, height);
  const release = () => {
    canvas.width = 0;
    canvas.height = 0;
  };
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    release();
    throw new Error("Canvas de exportação indisponível.");
  }
  return {
    context,
    encode: (type) => canvas.convertToBlob({ type, quality: jpegQuality }),
    release,
  };
}

try {
  if (
    typeof createImageBitmap !== "function" ||
    typeof OffscreenCanvas !== "function" ||
    typeof OffscreenCanvas.prototype.convertToBlob !== "function"
  ) {
    throw new Error("APIs de exportação indisponíveis.");
  }
  offscreenSurface(1, 1).release();
  port.onmessage = async ({ data }) => {
    try {
      const blob = await renderExport(
        data,
        async () => {
          const bitmap = await createImageBitmap(data.photo.decodeBlob);
          return {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            release: () => bitmap.close(),
          };
        },
        offscreenSurface,
        (stage) => port.postMessage({ kind: "progress", stage }),
      );
      port.postMessage({ kind: "complete", blob });
    } catch {
      port.postMessage({ kind: "error" });
    }
  };
  port.postMessage({ kind: "ready" });
} catch {
  port.postMessage({ kind: "unsupported" });
}
