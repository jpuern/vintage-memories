import type { Preset } from "../engine/effects";
import { imageLimits } from "./limits";
import {
  decodePhoto,
  getPreviewDecodeSize,
  type ImportedPhoto,
  releasePreview,
  renderPreview,
} from "./preview";
import { applyPrintFrame } from "./print-frame";
import { createVintageRenderer } from "./vintage-renderer";

export interface ViewerFrames {
  original: HTMLCanvasElement;
  edited?: HTMLCanvasElement;
}

export function releaseViewerFrames(frames: ViewerFrames): void {
  releasePreview(frames.original);
  if (frames.edited) releasePreview(frames.edited);
}

export function viewerDetailEdge({
  width,
  height,
}: ImportedPhoto["originalSize"]): number {
  const ratio = Math.max(width, height) / Math.min(width, height);
  // Leave room for rounding the shorter side to a whole pixel during decoding.
  const pixels = imageLimits.viewerMaxPixels - imageLimits.viewerMaxEdge / 2;
  return Math.min(
    imageLimits.viewerMaxEdge,
    Math.floor(Math.sqrt(pixels * ratio)),
  );
}

export async function renderViewerDetail(
  photo: ImportedPhoto,
  appearance: { preset: Preset; intensity: number } | undefined,
  signal: AbortSignal,
): Promise<ViewerFrames> {
  const size = getPreviewDecodeSize(
    photo.source,
    viewerDetailEdge(photo.originalSize),
  );
  signal.throwIfAborted();
  const decoded = await decodePhoto(photo.source, size, false);
  let original: HTMLCanvasElement;
  try {
    signal.throwIfAborted();
    original = renderPreview(photo.source, decoded, size);
  } finally {
    decoded.release();
  }

  const frames: ViewerFrames = { original };
  if (!appearance) return frames;

  // The one-shot renderer releases the higher resolution pixels as soon as it finishes.
  const renderer = createVintageRenderer({ ...photo, canvas: original });
  const abort = () => renderer.dispose();
  signal.addEventListener("abort", abort, { once: true });
  try {
    const { preset, intensity } = appearance;
    const pixels = await renderer.render(intensity, preset);
    signal.throwIfAborted();
    const edited = document.createElement("canvas");
    frames.edited = edited;
    edited.width = original.width;
    edited.height = original.height;
    const context = edited.getContext("2d");
    if (!context) throw new Error("A prévia ampliada está indisponível.");
    context.putImageData(pixels, 0, 0);
    applyPrintFrame(context, preset.frame, intensity);
    return frames;
  } catch (error) {
    releaseViewerFrames(frames);
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
    renderer.dispose();
  }
}
