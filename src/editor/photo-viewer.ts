import type { Preset } from "../engine/effects";
import type { ImportedPhoto } from "../image/preview";
import {
  releaseViewerFrames,
  renderViewerDetail,
  type ViewerFrames,
  viewerDetailEdge,
} from "../image/viewer-preview";
import {
  constrain,
  contain,
  fitTransform,
  maxViewerZoom,
  type Point,
  type ViewSize,
  zoomAt,
} from "./viewer-geometry";

interface ViewerSource {
  photo: ImportedPhoto;
  original: HTMLCanvasElement;
  filtered: HTMLCanvasElement;
  appearance?: { preset: Preset; intensity: number };
}

interface Session {
  source: ViewerSource;
  edited: boolean;
  controller: AbortController;
  detail?: ViewerFrames;
  requestedDetail: boolean;
}

interface Contact {
  start: Point;
  point: Point;
  moved: boolean;
}

const distance = (a: Point, b: Point): number =>
  Math.hypot(a.x - b.x, a.y - b.y);
const center = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const origin = { x: 0, y: 0 };

export function initializePhotoViewer(
  preview: HTMLElement,
  onClose: () => void,
) {
  const dialog = document.querySelector<HTMLDialogElement>("#photo-viewer");
  const openButton =
    document.querySelector<HTMLButtonElement>("#open-photo-viewer");
  const closeButton =
    document.querySelector<HTMLButtonElement>("#viewer-close");
  const originalButton =
    document.querySelector<HTMLButtonElement>("#viewer-original");
  const editedButton =
    document.querySelector<HTMLButtonElement>("#viewer-edited");
  const increase = document.querySelector<HTMLButtonElement>("#viewer-zoom-in");
  const decrease =
    document.querySelector<HTMLButtonElement>("#viewer-zoom-out");
  const reset = document.querySelector<HTMLButtonElement>("#viewer-reset");
  const viewport = document.querySelector<HTMLElement>("#viewer-viewport");
  const image = document.querySelector<HTMLElement>("#viewer-image");
  const level = document.querySelector<HTMLElement>("#viewer-zoom-value");
  const status = document.querySelector<HTMLElement>("#viewer-status");
  if (
    !dialog ||
    !openButton ||
    !closeButton ||
    !originalButton ||
    !editedButton ||
    !increase ||
    !decrease ||
    !reset ||
    !viewport ||
    !image ||
    !level ||
    !status
  ) {
    throw new Error("Visualizador de foto indisponível.");
  }

  let available: ViewerSource | undefined;
  let active: Session | undefined;
  let view = fitTransform;
  let fit: ViewSize = { width: 0, height: 0 };
  let bounds: ViewSize = fit;
  let viewportCenter = origin;
  let detailTimer: ReturnType<typeof setTimeout> | undefined;
  let decoding = false;

  const contacts = new Map<number, Contact>();
  let usedPinch = false;
  let lastPointerType = "";
  let lastTap: { point: Point; time: number } | undefined;

  const draw = () => {
    view = constrain(view, fit, bounds);
    image.style.transform = `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`;
    const percent = `${Math.round(view.scale * 100)}%`;
    if (level.textContent !== percent) level.textContent = percent;
    decrease.disabled = view.scale <= 1;
    increase.disabled = view.scale >= maxViewerZoom;
    viewport.toggleAttribute("data-zoomed", view.scale > 1);
  };

  const showFrames = (session: Session) => {
    const original = session.detail?.original ?? session.source.original;
    const edited = session.detail?.edited ?? session.source.filtered;
    if (original.parentElement !== image)
      image.replaceChildren(original, edited);
    original.hidden = session.edited;
    edited.hidden = !session.edited;
    originalButton.setAttribute("aria-pressed", String(!session.edited));
    editedButton.setAttribute("aria-pressed", String(session.edited));
    editedButton.disabled = !session.source.appearance;
  };

  const loadDetail = async (session: Session) => {
    session.requestedDetail = true;
    decoding = true;
    status.textContent = "Carregando detalhes…";
    try {
      const frames = await renderViewerDetail(
        session.source.photo,
        session.source.appearance,
        session.controller.signal,
      );
      if (active !== session) {
        releaseViewerFrames(frames);
        return;
      }
      frames.original.setAttribute("role", "img");
      frames.original.setAttribute("aria-label", "Foto original ampliada");
      if (frames.edited) {
        frames.edited.setAttribute("role", "img");
        frames.edited.setAttribute("aria-label", "Foto editada ampliada");
      }
      session.detail = frames;
      showFrames(session);
      status.textContent = "";
    } catch {
      if (active === session)
        status.textContent = "Detalhes indisponíveis nesta foto.";
    } finally {
      decoding = false;
      if (active !== session) queueDetail();
    }
  };

  function queueDetail(): void {
    clearTimeout(detailTimer);
    const session = active;
    if (!session || view.scale <= 1 || decoding || session.requestedDetail)
      return;
    const { original, photo } = session.source;
    const originalEdge = Math.max(original.width, original.height);
    if (
      Math.max(photo.originalSize.width, photo.originalSize.height) <=
        originalEdge ||
      viewerDetailEdge(photo.originalSize) <= originalEdge
    )
      return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (
      Math.max(fit.width, fit.height) * view.scale * density <=
      originalEdge * 1.15
    )
      return;
    detailTimer = setTimeout(() => {
      if (active === session) void loadDetail(session);
    }, 160);
  }

  const layout = () => {
    if (!active) return;
    const rect = viewport.getBoundingClientRect();
    bounds = { width: rect.width, height: rect.height };
    viewportCenter = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    const next = contain(active.source.photo.originalSize, bounds);
    const ratio = fit.width > 0 ? next.width / fit.width : 1;
    view = { ...view, x: view.x * ratio, y: view.y * ratio };
    fit = next;
    image.style.width = `${fit.width}px`;
    image.style.height = `${fit.height}px`;
    draw();
    queueDetail();
  };
  const resize = new ResizeObserver(layout);

  const close = () => {
    const session = active;
    if (!session) return;
    active = undefined;
    resize.disconnect();
    clearTimeout(detailTimer);
    session.controller.abort();
    for (const id of contacts.keys()) {
      if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
    }
    contacts.clear();
    usedPinch = false;
    lastTap = undefined;
    image.replaceChildren();
    if (session.detail) releaseViewerFrames(session.detail);
    preview.append(session.source.original, session.source.filtered);
    if (dialog.open) dialog.close();
    onClose();
    if (!openButton.disabled) openButton.focus({ preventScroll: true });
  };

  const open = () => {
    if (!available || dialog.open) return false;
    active = {
      source: available,
      edited: Boolean(available.appearance && available.original.hidden),
      controller: new AbortController(),
      requestedDetail: false,
    };
    view = fitTransform;
    fit = { width: 0, height: 0 };
    status.textContent = "";
    showFrames(active);
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
    layout();
    resize.observe(viewport);
    return true;
  };
  openButton.addEventListener("click", open);
  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) close();
  });

  originalButton.addEventListener("click", () => {
    if (!active) return;
    active.edited = false;
    showFrames(active);
  });
  editedButton.addEventListener("click", () => {
    if (!active?.source.appearance) return;
    active.edited = true;
    showFrames(active);
  });

  const zoom = (scale: number, anchor = origin) => {
    view = zoomAt(view, scale, anchor);
    draw();
    queueDetail();
  };
  const resetView = () => {
    view = fitTransform;
    draw();
    queueDetail();
  };
  increase.addEventListener("click", () => zoom(view.scale * 1.4));
  decrease.addEventListener("click", () => zoom(view.scale / 1.4));
  reset.addEventListener("click", resetView);
  const move = (x: number, y: number) => {
    view = { ...view, x: view.x + x, y: view.y + y };
    draw();
  };
  viewport.tabIndex = 0;
  viewport.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? 100 : 40;
    switch (event.key) {
      case "+":
      case "=":
        zoom(view.scale * 1.4);
        break;
      case "-":
        zoom(view.scale / 1.4);
        break;
      case "0":
      case "Home":
        resetView();
        break;
      case "ArrowLeft":
        move(step, 0);
        break;
      case "ArrowRight":
        move(-step, 0);
        break;
      case "ArrowUp":
        move(0, step);
        break;
      case "ArrowDown":
        move(0, -step);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  const relative = ({ x, y }: Point): Point => ({
    x: x - viewportCenter.x,
    y: y - viewportCenter.y,
  });
  const toggleZoom = (point: Point) =>
    view.scale > 1.05 ? resetView() : zoom(2, relative(point));
  viewport.addEventListener("dblclick", (event) => {
    if (lastPointerType === "mouse")
      toggleZoom({ x: event.clientX, y: event.clientY });
  });
  const capture = (id: number, point: Point, pointerType: string) => {
    contacts.set(id, { start: point, point, moved: false });
    lastPointerType = pointerType;
    viewport.setPointerCapture(id);
    if (contacts.size === 2) {
      usedPinch = true;
      lastTap = undefined;
    }
  };
  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || contacts.size >= 2) return;
    capture(
      event.pointerId,
      { x: event.clientX, y: event.clientY },
      event.pointerType,
    );
  });
  viewport.addEventListener("pointermove", (event) => {
    const contact = contacts.get(event.pointerId);
    if (!contact) return;
    const before = contact.point;
    const point = { x: event.clientX, y: event.clientY };
    contact.point = point;
    contact.moved ||= distance(contact.start, point) > 9;
    const other = [...contacts.values()].find((value) => value !== contact);
    if (other) {
      const initialDistance = distance(before, other.point);
      if (initialDistance < 1) return;
      view = zoomAt(
        view,
        (view.scale * distance(point, other.point)) / initialDistance,
        relative(center(before, other.point)),
        relative(center(point, other.point)),
      );
      draw();
      queueDetail();
    } else if (contact.moved || usedPinch) {
      move(point.x - before.x, point.y - before.y);
    }
  });
  const endContact = (event: PointerEvent) => {
    const contact = contacts.get(event.pointerId);
    if (!contact) return;
    contacts.delete(event.pointerId);
    if (usedPinch) {
      usedPinch = contacts.size > 0;
      return;
    }
    if (
      event.type !== "pointerup" ||
      event.pointerType === "mouse" ||
      contact.moved
    ) {
      lastTap = undefined;
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    if (
      lastTap &&
      event.timeStamp - lastTap.time < 320 &&
      distance(lastTap.point, point) < 28
    ) {
      toggleZoom(point);
      lastTap = undefined;
    } else {
      lastTap = { point, time: event.timeStamp };
    }
  };
  viewport.addEventListener("pointerup", endContact);
  viewport.addEventListener("pointercancel", endContact);
  viewport.addEventListener("lostpointercapture", endContact);

  return {
    close,
    beginPinch(pointers: ReadonlyMap<number, Point>): boolean {
      if (!open()) return false;
      // Keep the same two contacts when the dialog takes over the gesture.
      for (const [id, point] of pointers) capture(id, point, "touch");
      return true;
    },
    setSource(source?: ViewerSource): void {
      available = source;
      openButton.disabled = !available;
    },
  };
}
