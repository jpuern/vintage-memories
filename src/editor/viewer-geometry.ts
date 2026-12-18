export interface Point {
  x: number;
  y: number;
}

export interface ViewSize {
  width: number;
  height: number;
}

export interface ViewTransform extends Point {
  scale: number;
}

export const fitTransform: ViewTransform = { x: 0, y: 0, scale: 1 };
export const maxViewerZoom = 4;

export function contain(image: ViewSize, viewport: ViewSize): ViewSize {
  const scale = Math.min(
    viewport.width / image.width,
    viewport.height / image.height,
  );
  return { width: image.width * scale, height: image.height * scale };
}

export function constrain(
  view: ViewTransform,
  fit: ViewSize,
  viewport: ViewSize,
): ViewTransform {
  const x = Math.max(0, (fit.width * view.scale - viewport.width) / 2);
  const y = Math.max(0, (fit.height * view.scale - viewport.height) / 2);
  return {
    scale: view.scale,
    x: Math.min(x, Math.max(-x, view.x)),
    y: Math.min(y, Math.max(-y, view.y)),
  };
}

export function zoomAt(
  view: ViewTransform,
  scale: number,
  from: Point,
  to = from,
): ViewTransform {
  const bounded = Math.min(maxViewerZoom, Math.max(1, scale));
  const ratio = bounded / view.scale;
  return {
    scale: bounded,
    x: to.x - (from.x - view.x) * ratio,
    y: to.y - (from.y - view.y) * ratio,
  };
}
