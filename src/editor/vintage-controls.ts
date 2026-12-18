import {
  calibrationId,
  hybridReferenceCandidate,
  vintageFinalCandidate,
} from "../engine/calibration";
import type { Preset } from "../engine/effects";
import { authoredHybridOptions, hybridOptions } from "../engine/hybrid-options";
import { vintageClassic } from "../engine/vintage-classic";
import { vintageOptions } from "../engine/vintage-variations";
import { type ImportedPhoto, releasePreview } from "../image/preview";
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

  for (const option of vintageOptions) {
    variation.add(
      new Option(
        option === vintageClassic ? "Vintage Classic v1" : option.name,
        option.id,
      ),
    );
  }
  const laboratories = [
    { label: "Hybrid · recursos sintéticos", options: hybridOptions },
    { label: "Hybrid · recursos autorais", options: authoredHybridOptions },
  ];
  for (const { label, options } of laboratories) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const option of options)
      group.append(new Option(option.name, option.id));
    variation.add(group);
  }
  let preset = vintageClassic;
  const defaults = vintageClassic.intensity;
  slider.min = String(defaults.min);
  slider.max = String(defaults.max);
  slider.step = String(defaults.step);
  let intensity = defaults.default;
  let view: "original" | "vintage" = "vintage";
  let current: ActivePreview | undefined;
  const calibration = initializeCalibrationControls(
    (next, amount) => {
      if (preset.id === calibrationId) selectPreset(next, amount);
    },
    () => intensity,
  );
  variation.add(
    new Option(hybridReferenceCandidate.name, hybridReferenceCandidate.id),
  );
  variation.add(
    new Option(vintageFinalCandidate.name, vintageFinalCandidate.id),
  );
  variation.add(new Option(calibration.preset.name, calibrationId));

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
        ? "O pacote experimental não pôde ser carregado. Tente novamente ou selecione uma versão procedural."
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
    calibration.setVisible(next.id === calibrationId);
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
    const next = [
      ...vintageOptions,
      ...hybridOptions,
      ...authoredHybridOptions,
      hybridReferenceCandidate,
      vintageFinalCandidate,
      calibration.preset,
    ].find(({ id }) => id === variation.value);
    if (!next || next === preset) return;
    selectPreset(
      next,
      next === vintageFinalCandidate ? next.intensity.default : intensity,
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
