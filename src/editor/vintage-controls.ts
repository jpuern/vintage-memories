import {
  calibrationId,
  hybridReferenceCandidate,
  vintageFinalCandidate,
} from "../engine/calibration";
import { filmBaselines, officialPresets } from "../engine/catalog";
import type { Preset } from "../engine/effects";
import { authoredHybridOptions, hybridOptions } from "../engine/hybrid-options";
import { vintageClassic } from "../engine/vintage-classic";
import { vintageOptions } from "../engine/vintage-variations";
import { type ImportedPhoto, releasePreview } from "../image/preview";
import { applyPrintFrame } from "../image/print-frame";
import { createVintageRenderer } from "../image/vintage-renderer";
import { initializeCalibrationControls } from "./calibration-controls";
import { initializeFilterGallery } from "./filter-gallery";
import { initializePhotoViewer } from "./photo-viewer";
import type { Point } from "./viewer-geometry";

const lastFilterKey = "vintage-memories:filter";

function lastFilter(): Preset {
  try {
    const saved = localStorage.getItem(lastFilterKey);
    return officialPresets.find(({ id }) => id === saved) ?? vintageClassic;
  } catch {
    return vintageClassic;
  }
}

interface ActivePreview {
  photo: ImportedPhoto;
  original: HTMLCanvasElement;
  filtered: HTMLCanvasElement;
  renderer: ReturnType<typeof createVintageRenderer>;
  pendingFrame: number;
  revision: number;
  rendering: boolean;
  renderedAmount?: number;
  failed: boolean;
}

export function initializeVintageControls(
  preview: HTMLElement,
  onReady: (preset: Preset, amount?: number) => void,
) {
  const controls = document.querySelector<HTMLElement>("#vintage-controls");
  const originalButton =
    document.querySelector<HTMLButtonElement>("#view-original");
  const vintageButton =
    document.querySelector<HTMLButtonElement>("#view-vintage");
  const variation =
    document.querySelector<HTMLSelectElement>("#vintage-variation");
  const slider = document.querySelector<HTMLInputElement>("#vintage-intensity");
  const value = document.querySelector("#intensity-value");
  const reset = document.querySelector<HTMLButtonElement>("#reset-intensity");
  const status = document.querySelector("#vintage-status");
  const galleryElement = document.querySelector<HTMLElement>("#filter-gallery");
  const experiments = document.querySelector<HTMLElement>(
    "#experimental-filters",
  );
  const selectedLabel = document.querySelector("#selected-filter");

  if (
    !controls ||
    !originalButton ||
    !vintageButton ||
    !variation ||
    !slider ||
    !value ||
    !reset ||
    !status ||
    !galleryElement ||
    !experiments ||
    !selectedLabel
  ) {
    throw new Error("Controles do filtro indisponíveis.");
  }

  const development = new URLSearchParams(location.search).get("dev") === "1";
  let preset = lastFilter();
  const defaults = preset.intensity;
  slider.min = String(defaults.min);
  slider.max = String(defaults.max);
  slider.step = String(defaults.step);
  let intensity = defaults.default;
  let view: "original" | "vintage" = "vintage";
  let current: ActivePreview | undefined;
  let held: number | undefined;
  const touches = new Map<number, Point>();
  let touchStart: Point | undefined;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  const gallery = initializeFilterGallery(galleryElement, (next) =>
    choose(next.id),
  );
  const experimental = new Map<string, Preset>();
  const calibration = development
    ? initializeCalibrationControls(
        (next, amount) => {
          if (preset.id === calibrationId) selectPreset(next, amount);
        },
        () => intensity,
      )
    : undefined;
  if (calibration) {
    experiments.hidden = false;
    for (const option of officialPresets)
      variation.add(new Option(option.name, option.id));
    const groups = [
      {
        label: "Comparação experimental",
        options: [
          ...vintageOptions,
          hybridReferenceCandidate,
          vintageFinalCandidate,
        ],
      },
      { label: "Hybrid · recursos sintéticos", options: hybridOptions },
      { label: "Hybrid · recursos autorais", options: authoredHybridOptions },
      { label: "Filmes · versões anteriores", options: filmBaselines },
      { label: "Desenvolvimento", options: [calibration.preset] },
    ];
    for (const { label, options } of groups) {
      const group = document.createElement("optgroup");
      group.label = label;
      for (const option of options) {
        group.append(new Option(option.name, option.id));
        experimental.set(option.id, option);
      }
      variation.add(group);
    }
  }

  const refresh = () => {
    const original =
      held !== undefined || view === "original" || intensity === 0;
    originalButton.setAttribute("aria-pressed", String(original));
    vintageButton.setAttribute("aria-pressed", String(!original));
    slider.setAttribute("aria-valuetext", `${intensity}%`);
    value.textContent = `${intensity}%`;

    selectedLabel.textContent = preset.name;
    variation.value = preset.id;
    gallery.select(preset.id);
    onReady(
      preset,
      current && (intensity === 0 || current.renderedAmount === intensity)
        ? intensity
        : undefined,
    );
    if (!current) {
      viewer.setSource();
      status.textContent = "";
      return;
    }

    const showFiltered = !original && current.renderedAmount !== undefined;
    current.original.hidden = showFiltered;
    current.filtered.hidden = !showFiltered;
    const ready = intensity === 0 || current.renderedAmount === intensity;
    viewer.setSource(
      ready || current.failed
        ? {
            photo: current.photo,
            original: current.original,
            filtered: current.filtered,
            appearance:
              ready && intensity > 0 ? { preset, intensity } : undefined,
          }
        : undefined,
    );
    status.textContent = current.failed
      ? preset.hybridPack || preset.id.startsWith("hybrid-")
        ? "Não foi possível carregar os recursos do filtro. Tente novamente ou selecione outro filtro."
        : "Não foi possível aplicar o efeito. Ajuste a intensidade para tentar novamente."
      : !original && intensity > 0 && current.renderedAmount !== intensity
        ? "Processando prévia…"
        : "";
    if (intensity === 0 || current.renderedAmount === intensity) {
      const source = current;
      gallery.afterPreview(() =>
        current === source &&
        intensity === preset.intensity.default &&
        source.renderedAmount === intensity
          ? { id: preset.id, canvas: source.filtered }
          : undefined,
      );
    }
  };
  const viewer = initializePhotoViewer(preview, refresh);

  const schedule = (source: ActivePreview): void => {
    if (
      current !== source ||
      source.rendering ||
      source.pendingFrame ||
      source.failed ||
      intensity === 0 ||
      source.renderedAmount === intensity
    ) {
      return;
    }
    source.pendingFrame = requestAnimationFrame(() => {
      source.pendingFrame = 0;
      void render(source);
    });
  };

  const render = async (source: ActivePreview): Promise<void> => {
    if (
      current !== source ||
      intensity === 0 ||
      source.renderedAmount === intensity
    ) {
      return;
    }
    const revision = source.revision;
    const amount = intensity;
    const appearance = preset;
    source.rendering = true;

    try {
      const pixels = await source.renderer.render(amount, appearance);
      if (current !== source || revision !== source.revision) {
        return;
      }
      const context = source.filtered.getContext("2d");
      if (!context) {
        throw new Error("A prévia processada está indisponível.");
      }
      context.putImageData(pixels, 0, 0);
      applyPrintFrame(context, appearance.frame, amount);
      source.renderedAmount = amount;
      source.filtered.setAttribute(
        "aria-label",
        `Prévia ${appearance.name}, intensidade ${amount}%`,
      );
    } catch {
      if (current === source && revision === source.revision) {
        source.failed = true;
      }
    } finally {
      source.rendering = false;
      if (current === source) {
        refresh();
        schedule(source);
      }
    }
  };

  const updateIntensity = (amount: number): void => {
    intensity = amount;
    slider.value = String(amount);
    view = "vintage";
    if (current) {
      current.revision++;
      current.failed = false;
      schedule(current);
    }
    refresh();
  };

  function selectPreset(next: Preset, amount = intensity): void {
    preset = next;
    if (current) current.renderedAmount = undefined;
    calibration?.setVisible(next.id === calibrationId);
    updateIntensity(amount);
  }

  originalButton.addEventListener("click", () => {
    view = "original";
    refresh();
  });
  vintageButton.addEventListener("click", () => {
    view = "vintage";
    refresh();
  });
  function choose(chosen: string) {
    const official = officialPresets.find(({ id }) => id === chosen);
    const next =
      official ??
      (chosen === calibrationId
        ? calibration?.preset
        : experimental.get(chosen));
    if (!next || next === preset) return;
    if (official) {
      try {
        localStorage.setItem(lastFilterKey, official.id);
      } catch {
        // The selection still applies for the current session.
      }
    }
    selectPreset(
      next,
      official ||
        next === vintageFinalCandidate ||
        next.id === "vintage-classic-v1"
        ? next.intensity.default
        : intensity,
    );
  }
  variation.addEventListener("change", () => choose(variation.value));
  const stopHolding = () => {
    clearTimeout(holdTimer);
    touchStart = undefined;
    if (held !== undefined) {
      held = undefined;
      refresh();
    }
  };
  preview.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    if (event.pointerType === "touch") {
      if (touches.size === 0 && !(event.target instanceof HTMLCanvasElement))
        return;
      if (touches.size >= 2) return;
      const point = { x: event.clientX, y: event.clientY };
      touches.set(event.pointerId, point);
      preview.setPointerCapture(event.pointerId);
      if (touches.size === 2) {
        stopHolding();
        if (viewer.beginPinch(touches)) touches.clear();
      } else {
        touchStart = point;
        holdTimer = setTimeout(() => {
          held = event.pointerId;
          refresh();
        }, 350);
      }
      return;
    }
    if (!event.isPrimary || !(event.target instanceof HTMLCanvasElement))
      return;
    held = event.pointerId;
    preview.setPointerCapture(event.pointerId);
    refresh();
  });
  preview.addEventListener("pointermove", ({ pointerId, clientX, clientY }) => {
    if (!touches.has(pointerId)) return;
    touches.set(pointerId, { x: clientX, y: clientY });
    if (
      touchStart &&
      Math.hypot(clientX - touchStart.x, clientY - touchStart.y) > 10
    )
      stopHolding();
  });
  const release = ({ pointerId }: PointerEvent) => {
    if (touches.delete(pointerId) || held === pointerId) stopHolding();
  };
  preview.addEventListener("pointerup", release);
  preview.addEventListener("pointercancel", release);
  preview.addEventListener("lostpointercapture", release);
  preview.addEventListener("contextmenu", (event) => {
    if (held !== undefined) event.preventDefault();
  });
  slider.addEventListener("input", () => updateIntensity(slider.valueAsNumber));
  reset.addEventListener("click", () =>
    updateIntensity(preset.intensity.default),
  );

  return {
    setPhoto(photo?: ImportedPhoto): void {
      viewer.close();
      touches.clear();
      stopHolding();
      if (current) {
        cancelAnimationFrame(current.pendingFrame);
        current.renderer.dispose();
        releasePreview(current.filtered);
      }
      current = undefined;
      gallery.setPhoto(photo);
      controls.hidden = !photo;
      if (!photo) {
        preview.replaceChildren();
        refresh();
        return;
      }

      const filtered = document.createElement("canvas");
      filtered.width = photo.canvas.width;
      filtered.height = photo.canvas.height;
      filtered.setAttribute("role", "img");
      current = {
        photo,
        original: photo.canvas,
        filtered,
        renderer: createVintageRenderer(photo),
        pendingFrame: 0,
        revision: 0,
        rendering: false,
        failed: false,
      };
      preview.style.setProperty(
        "--photo-ratio",
        String(filtered.width / filtered.height),
      );
      preview.replaceChildren(photo.canvas, filtered);
      updateIntensity(preset.intensity.default);
    },
  };
}
