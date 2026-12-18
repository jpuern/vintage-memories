import { officialPresets } from "../engine/catalog";
import type { Preset } from "../engine/effects";
import { fitWithinMaxEdge } from "../engine/geometry";
import { type ImportedPhoto, releasePreview } from "../image/preview";
import { applyPrintFrame } from "../image/print-frame";
import { createVintageRenderer } from "../image/vintage-renderer";

const thumbnailEdge = 160;

export function initializeFilterGallery(
  element: HTMLElement,
  select: (preset: Preset) => void,
) {
  const cards = officialPresets.map((preset) => {
    const label = document.createElement("label");
    label.className = "filter-card";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "photo-filter";
    radio.value = preset.id;
    radio.addEventListener("change", () => {
      if (radio.checked) select(preset);
    });
    const image = document.createElement("span");
    image.className = "filter-card__image";
    image.setAttribute("aria-hidden", "true");
    const canvas = document.createElement("canvas");
    canvas.hidden = true;
    const marker = document.createElement("span");
    marker.className = "filter-card__check";
    image.append(canvas, marker);
    const caption = document.createElement("span");
    caption.className = "filter-card__name";
    caption.textContent = preset.name;
    label.append(radio, image, caption);
    element.append(label);
    return { preset, radio, canvas };
  });

  let photo: ImportedPhoto | undefined;
  let started = false;
  let pendingFrame = 0;
  let pendingStart = 0;
  let renderer: ReturnType<typeof createVintageRenderer> | undefined;

  const draw = (
    target: HTMLCanvasElement,
    source: HTMLCanvasElement,
    width: number,
    height: number,
  ) => {
    target.width = width;
    target.height = height;
    const ctx = target.getContext("2d");
    if (!ctx) throw new Error("Miniatura indisponível.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, height);
  };
  const reveal = (target: HTMLCanvasElement) => {
    target.dataset.ready = "true";
    target.hidden = false;
  };

  const build = async (
    active: ImportedPhoto,
    ready?: { id: string; canvas: HTMLCanvasElement },
  ) => {
    if (photo !== active) return;
    const { width, height } = fitWithinMaxEdge(active.canvas, thumbnailEdge);
    const small = document.createElement("canvas");
    let worker: ReturnType<typeof createVintageRenderer> | undefined;
    try {
      const reusable = cards.find(({ preset }) => preset.id === ready?.id);
      if (ready && reusable) {
        draw(reusable.canvas, ready.canvas, width, height);
        reveal(reusable.canvas);
      }
      draw(small, active.canvas, width, height);
      worker = createVintageRenderer({ ...active, canvas: small }, "thumbnail");
      renderer = worker;
      for (const { preset, canvas } of cards) {
        if (photo !== active) return;
        if (canvas.dataset.ready) continue;
        const data = await worker.render(preset.intensity.default, preset);
        if (photo !== active) return;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.putImageData(data, 0, 0);
        applyPrintFrame(ctx, preset.frame, preset.intensity.default);
        reveal(canvas);
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    } catch {
      // A failed thumbnail leaves the corresponding filter selectable by text.
    } finally {
      if (renderer === worker) {
        worker?.dispose();
        renderer = undefined;
      }
      releasePreview(small);
    }
  };

  return {
    select(id: string) {
      for (const { radio } of cards) radio.checked = radio.value === id;
    },
    setPhoto(next?: ImportedPhoto) {
      photo = next;
      started = false;
      cancelAnimationFrame(pendingFrame);
      clearTimeout(pendingStart);
      renderer?.dispose();
      renderer = undefined;
      element.scrollLeft = 0;
      for (const { canvas } of cards) {
        canvas.hidden = true;
        delete canvas.dataset.ready;
        releasePreview(canvas);
      }
    },
    afterPreview(
      ready: () => { id: string; canvas: HTMLCanvasElement } | undefined,
    ) {
      if (!photo || started) return;
      const active = photo;
      started = true;
      // Queue the small jobs after the main preview can paint.
      pendingFrame = requestAnimationFrame(() => {
        const selected = cards.find(({ radio }) => radio.checked)?.radio
          .parentElement;
        if (selected && element.scrollWidth > element.clientWidth) {
          const view = element.getBoundingClientRect();
          const card = selected.getBoundingClientRect();
          if (card.right > view.right)
            element.scrollLeft += card.right - view.right + 4;
        }
        pendingStart = window.setTimeout(() => void build(active, ready()), 0);
      });
    },
  };
}
