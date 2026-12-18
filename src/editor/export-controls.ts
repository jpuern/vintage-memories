import type { Preset } from "../engine/effects";
import { exportPhoto } from "../image/export-photo";
import { exportFilename } from "../image/export-settings";
import type { ImportedPhoto } from "../image/preview";

export function initializeExportControls() {
  const controls = document.querySelector<HTMLElement>("#export-controls");
  const format = document.querySelector<HTMLSelectElement>("#export-format");
  const hint = document.querySelector("#export-hint");
  const button = document.querySelector<HTMLButtonElement>("#save-photo");
  const status = document.querySelector("#export-status");
  const downloadRegion =
    document.querySelector<HTMLElement>("#export-download");
  if (!controls || !format || !hint || !button || !status || !downloadRegion) {
    throw new Error("Controles de exportação indisponíveis.");
  }

  const download = document.createElement("a");
  download.textContent = "Baixar arquivo";
  downloadRegion.append(download);

  let photo: ImportedPhoto | undefined;
  let selection: { preset: Preset; intensity: number } | undefined;
  let importing = false;
  let active: AbortController | undefined;
  let resultUrl: string | undefined;
  let releaseTimer: ReturnType<typeof setTimeout> | undefined;

  const refresh = () => {
    controls.hidden = !photo;
    button.disabled = !photo || importing || Boolean(active) || !selection;
    button.setAttribute("aria-busy", String(Boolean(active)));
  };

  const clearDownload = () => {
    clearTimeout(releaseTimer);
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      resultUrl = undefined;
    }
    download.removeAttribute("href");
    downloadRegion.hidden = true;
  };

  const cancel = () => {
    clearDownload();
    if (active && !active.signal.aborted) {
      active.abort();
      status.textContent = "Salvamento cancelado.";
    } else if (!active) {
      status.textContent = "";
    }
  };

  format.addEventListener("change", () => {
    hint.textContent =
      format.value === "image/png"
        ? "PNG preserva a transparência."
        : "JPEG usa fundo branco nas áreas transparentes.";
  });

  button.addEventListener("click", async () => {
    if (!photo || importing || active || !selection) {
      return;
    }

    clearDownload();
    const snapshot = photo;
    const captured = selection;
    const selectedFormat =
      format.value === "image/png" ? "image/png" : "image/jpeg";
    const controller = new AbortController();
    active = controller;
    status.textContent = "Preparando foto em resolução original…";
    refresh();

    try {
      const blob = await exportPhoto(
        {
          photo: snapshot.source,
          seed: snapshot.seed,

          ...captured,
          format: selectedFormat,
        },
        controller.signal,
        (stage) => {
          if (!controller.signal.aborted) {
            status.textContent =
              stage === "processing" ? "Processando foto…" : "Gerando arquivo…";
          }
        },
      );
      controller.signal.throwIfAborted();
      resultUrl = URL.createObjectURL(blob);
      download.href = resultUrl;
      download.download = exportFilename(
        snapshot.file.name,
        selectedFormat,
        captured.preset,
        captured.intensity,
      );
      downloadRegion.hidden = false;
      status.textContent =
        "Foto pronta. Se o download não começar, use o link abaixo.";
      releaseTimer = setTimeout(() => {
        clearDownload();
        status.textContent = "";
      }, 60_000);
      download.click();
    } catch {
      if (!controller.signal.aborted) {
        clearDownload();
        status.textContent =
          "Não foi possível salvar a foto. Tente novamente ou use uma foto menor.";
      }
    } finally {
      active = undefined;
      refresh();
    }
  });

  return {
    setPhoto(next?: ImportedPhoto): void {
      cancel();
      photo = next;
      selection = undefined;
      refresh();
    },
    setLoading(loading: boolean): void {
      importing = loading;
      if (loading) {
        cancel();
      }
      refresh();
    },
    setPreviewSettings(preset: Preset, readyIntensity?: number): void {
      selection =
        readyIntensity === undefined
          ? undefined
          : { preset, intensity: readyIntensity };
      refresh();
    },
  };
}
