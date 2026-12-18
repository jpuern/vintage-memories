import {
  calibrationControlKeys,
  calibrationControls,
  calibrationLayerKeys,
  calibrationLayers,
  calibrationPreset,
  defaultCalibrationIntensity,
  finalCalibration,
  initialCalibration,
  parseCalibration,
  serializeCalibration,
} from "../engine/calibration";
import type { Preset } from "../engine/effects";

export function initializeCalibrationControls(
  onChange: (preset: Preset, intensity?: number) => void,
  getIntensity: () => number,
) {
  const panel = document.querySelector<HTMLDetailsElement>("#calibration");
  const fields = document.querySelector("#calibration-fields");
  const status = document.querySelector("#calibration-status");
  const reset = document.querySelector("#calibration-reset");
  const final = document.querySelector("#calibration-final");
  const save = document.querySelector("#calibration-save");
  const load = document.querySelector("#calibration-load");
  if (!panel || !fields || !status || !reset || !final || !save || !load) {
    throw new Error("Controles de calibração indisponíveis.");
  }

  let parameters = initialCalibration();
  let preset = calibrationPreset(parameters);
  const refreshers: (() => void)[] = [];
  const changed = (intensity?: number) => {
    preset = calibrationPreset(parameters);
    for (const refresh of refreshers) refresh();
    onChange(preset, intensity);
  };

  const addSlider = (
    key: (typeof calibrationControlKeys)[number],
    parent: Element,
  ) => {
    const { label, min, max } = calibrationControls[key];
    const row = document.createElement("div");
    row.className = "calibration-slider";
    const caption = document.createElement("label");
    const input = document.createElement("input");
    const output = document.createElement("output");
    input.id = `calibration-${key}`;
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = "1";
    caption.htmlFor = input.id;
    caption.textContent = label;
    output.htmlFor = input.id;
    output.setAttribute("aria-hidden", "true");
    input.addEventListener("input", () => {
      parameters.values[key] = input.valueAsNumber;
      status.textContent = "";
      changed();
    });
    refreshers.push(() => {
      const value = parameters.values[key];
      input.value = String(value);
      output.value = String(value);
    });
    row.append(caption, output, input);
    parent.append(row);
  };

  addSlider("opacity", fields);
  for (const layer of calibrationLayerKeys) {
    const group = document.createElement("div");
    group.className = "calibration-layer";
    const caption = document.createElement("label");
    const checkbox = document.createElement("input");
    const sliders = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.className = "visually-hidden";
    legend.textContent = calibrationLayers[layer];
    sliders.append(legend);
    checkbox.type = "checkbox";
    caption.append(checkbox, calibrationLayers[layer]);
    checkbox.addEventListener("change", () => {
      parameters.layers[layer] = checkbox.checked;
      status.textContent = "";
      changed();
    });
    refreshers.push(() => {
      checkbox.checked = parameters.layers[layer];
      sliders.disabled = !checkbox.checked;
    });
    group.append(caption);
    for (const key of calibrationControlKeys) {
      if (calibrationControls[key].layer === layer) addSlider(key, sliders);
    }
    if (sliders.childElementCount > 1) group.append(sliders);
    fields.append(group);
  }
  for (const refresh of refreshers) refresh();

  reset.addEventListener("click", () => {
    parameters = initialCalibration();
    changed(defaultCalibrationIntensity);
    status.textContent = "Configuração inicial restaurada.";
  });

  final.addEventListener("click", () => {
    parameters = finalCalibration();
    changed(defaultCalibrationIntensity);
    status.textContent = "Parâmetros do Final Candidate carregados.";
  });

  save.addEventListener("click", () => {
    const intensity = getIntensity();
    const blob = new Blob([serializeCalibration(parameters, intensity)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${preset.exportTag}-${intensity}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 5_000);
    status.textContent = "Configuração JSON exportada.";
  });

  load.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener(
      "change",
      async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          if (file.size > 32 * 1024) throw new Error("JSON acima de 32 KiB.");
          status.textContent = "Lendo configuração…";
          const restored = parseCalibration(await file.text());
          parameters = restored.parameters;
          changed(restored.intensity);
          status.textContent = "Configuração JSON aplicada.";
        } catch (error) {
          status.textContent =
            error instanceof SyntaxError || !(error instanceof Error)
              ? "Não foi possível ler a configuração JSON."
              : `Configuração rejeitada. ${error.message}`;
        }
      },
      { once: true },
    );
    input.click();
  });

  return {
    get preset() {
      return preset;
    },
    setVisible(visible: boolean) {
      if (visible && panel.hidden) panel.open = true;
      panel.hidden = !visible;
    },
  };
}
