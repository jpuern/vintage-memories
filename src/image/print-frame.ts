import type { Frame, PrintFrame } from "../engine/effects.ts";

export function printBounds(
  { width, height }: Frame,
  frame: PrintFrame,
  intensity: number,
) {
  const unit = Math.min(width, height) * (intensity / 100);
  const top = frame.top * unit;
  const bottom = frame.bottom * unit;
  const insideHeight = height - top - bottom;
  const scale = Math.min(
    1 - (2 * frame.side * unit) / width,
    insideHeight / height,
  );
  const photoWidth = width * scale;
  const photoHeight = height * scale;
  return {
    left: (width - photoWidth) / 2,
    top: top + (insideHeight - photoHeight) / 2,
    width: photoWidth,
    height: photoHeight,
  };
}

export function applyPrintFrame(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  frame: PrintFrame | undefined,
  intensity: number,
): void {
  if (!frame || intensity <= 0) return;
  const canvas = context.canvas;
  const bounds = printBounds(canvas, frame, intensity);

  context.save();
  // Self-draw uses the original canvas contents and clears the area outside
  // the print. The paper ring leaves transparent pixels inside the photo alone.
  context.globalCompositeOperation = "copy";
  context.imageSmoothingQuality = "high";
  context.drawImage(
    canvas,
    bounds.left,
    bounds.top,
    bounds.width,
    bounds.height,
  );
  context.globalCompositeOperation = "source-over";
  context.fillStyle = frame.color;
  const paper = new Path2D();
  paper.rect(0, 0, canvas.width, canvas.height);
  paper.rect(bounds.left, bounds.top, bounds.width, bounds.height);
  context.fill(paper, "evenodd");
  context.restore();
}
