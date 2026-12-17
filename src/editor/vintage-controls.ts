import type { Preset } from "../engine/effects";
import { vintageClassic } from "../engine/vintage-classic";
import { type ImportedPhoto, releasePreview } from "../image/preview";
import { createVintageRenderer } from "../image/vintage-renderer";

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
  const slider = document.querySelector<HTMLInputElement>("#vintage-intensity");
  const value = document.querySelector("#intensity-value");
  const reset = document.querySelector<HTMLButtonElement>("#reset-intensity");
  const status = document.querySelector("#vintage-status");

  if (
    !controls ||
    !originalButton ||
    !vintageButton ||
    !slider ||
    !value ||
    !reset ||
    !status
  ) {
    throw new Error("Controles do filtro indisponíveis.");
  }

  const defaults = vintageClassic.intensity;
  slider.min = String(defaults.min);
  slider.max = String(defaults.max);
  slider.step = String(defaults.step);
  let intensity = defaults.default;
  let view: "original" | "vintage" = "vintage";
  let current: ActivePreview | undefined;

  const refresh = () => {
    originalButton.setAttribute("aria-pressed", String(view === "original"));
    vintageButton.setAttribute("aria-pressed", String(view === "vintage"));
    slider.setAttribute("aria-valuetext", `${intensity}%`);
    value.textContent = `${intensity}%`;

    onReady(
      vintageClassic,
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
      ? "Não foi possível aplicar o efeito. Ajuste a intensidade para tentar novamente."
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
    source.rendering = true;

    try {
      const pixels = await source.renderer.render(amount);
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
        `Prévia Vintage Classic, intensidade ${amount}%`,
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

  originalButton.addEventListener("click", () => {
    view = "original";
    refresh();
  });
  vintageButton.addEventListener("click", () => {
    view = "vintage";
    refresh();
  });
  slider.addEventListener("input", () => updateIntensity(slider.valueAsNumber));
  reset.addEventListener("click", () => updateIntensity(defaults.default));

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
      updateIntensity(defaults.default);
    },
  };
}
