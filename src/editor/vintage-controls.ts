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

interface ActivePreview {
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

  if (
    !controls ||
    !originalButton ||
    !vintageButton ||
    !variation ||
    !slider ||
    !value ||
    !reset ||
    !status
  ) {
    throw new Error("Controles do filtro indisponíveis.");
  }

  for (const option of officialPresets)
    variation.add(new Option(option.name, option.id));
  const development = new URLSearchParams(location.search).get("dev") === "1";
  let preset = vintageClassic;
  const defaults = vintageClassic.intensity;
  slider.min = String(defaults.min);
  slider.max = String(defaults.max);
  slider.step = String(defaults.step);
  let intensity = defaults.default;
  let view: "original" | "vintage" = "vintage";
  let current: ActivePreview | undefined;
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
    originalButton.setAttribute("aria-pressed", String(view === "original"));
    vintageButton.setAttribute("aria-pressed", String(view === "vintage"));
    slider.setAttribute("aria-valuetext", `${intensity}%`);
    value.textContent = `${intensity}%`;

    vintageButton.textContent = preset.name;
    onReady(
      preset,
      current && (intensity === 0 || current.renderedAmount === intensity)
        ? intensity
        : undefined,
    );
    if (!current) {
      status.textContent = "";
      return;
    }

    const showFiltered =
      view === "vintage" &&
      intensity > 0 &&
      current.renderedAmount !== undefined;
    current.original.hidden = showFiltered;
    current.filtered.hidden = !showFiltered;
    status.textContent = current.failed
      ? preset.hybridPack || preset.id.startsWith("hybrid-")
        ? "Não foi possível carregar os recursos do filtro. Tente novamente ou selecione outro filtro."
        : "Não foi possível aplicar o efeito. Ajuste a intensidade para tentar novamente."
      : view === "vintage" &&
          intensity > 0 &&
          current.renderedAmount !== intensity
        ? "Processando prévia…"
        : "";
  };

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
  variation.addEventListener("change", () => {
    const chosen = variation.value;
    const official = officialPresets.find(({ id }) => id === chosen);
    const next =
      official ??
      (chosen === calibrationId
        ? calibration?.preset
        : experimental.get(chosen));
    if (!next || next === preset) return;
    selectPreset(
      next,
      official ||
        next === vintageFinalCandidate ||
        next.id === "vintage-classic-v1"
        ? next.intensity.default
        : intensity,
    );
  });
  slider.addEventListener("input", () => updateIntensity(slider.valueAsNumber));
  reset.addEventListener("click", () =>
    updateIntensity(preset.intensity.default),
  );

  return {
    setPhoto(photo?: ImportedPhoto): void {
      if (current) {
        cancelAnimationFrame(current.pendingFrame);
        current.renderer.dispose();
        releasePreview(current.filtered);
      }
      current = undefined;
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
        original: photo.canvas,
        filtered,
        renderer: createVintageRenderer(photo),
        pendingFrame: 0,
        revision: 0,
        rendering: false,
        failed: false,
      };
      preview.replaceChildren(photo.canvas, filtered);
      updateIntensity(preset.intensity.default);
    },
  };
}
