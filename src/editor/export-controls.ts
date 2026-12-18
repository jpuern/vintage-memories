import type { Preset } from "../engine/effects";
import { exportPhoto } from "../image/export-photo";
import { exportFilename } from "../image/export-settings";
import type { ImportedPhoto } from "../image/preview";

export function initializeExportControls() {
  const controls = document.querySelector<HTMLElement>("#export-controls");
  const format = document.querySelector<HTMLSelectElement>("#export-format");
  const hint = document.querySelector("#export-hint");
  const button = document.querySelector<HTMLButtonElement>("#save-photo");
  const prepareShare =
    document.querySelector<HTMLButtonElement>("#prepare-share");
  const status = document.querySelector("#export-status");
  const downloadRegion =
    document.querySelector<HTMLElement>("#export-download");
  if (
    !controls ||
    !format ||
    !hint ||
    !button ||
    !prepareShare ||
    !status ||
    !downloadRegion
  ) {
    throw new Error("Controles de exportação indisponíveis.");
  }

  const download = document.createElement("a");
  download.textContent = "Baixar arquivo";
  const share = document.createElement("button");
  share.type = "button";
  share.className = "button subtle-button";
  share.textContent = "Compartilhar foto";
  share.hidden = true;
  downloadRegion.append(download, share);

  let photo: ImportedPhoto | undefined;
  let selection: { preset: Preset; intensity: number } | undefined;
  let importing = false;
  let active: AbortController | undefined;
  let resultUrl: string | undefined;
  let shareFile: File | undefined;
  let releaseTimer: ReturnType<typeof setTimeout> | undefined;

  function canShare(file: File): boolean {
    try {
      return (
        typeof navigator.share === "function" &&
        navigator.canShare?.({ files: [file] }) === true
      );
    } catch {
      return false;
    }
  }

  const formatsShareable = {
    "image/jpeg": canShare(new File([" "], "foto.jpg", { type: "image/jpeg" })),
    "image/png": canShare(new File([" "], "foto.png", { type: "image/png" })),
  };
  const selectedFormat = () =>
    format.value === "image/png" ? "image/png" : "image/jpeg";
  const currentShare = () =>
    shareFile &&
    photo &&
    selection &&
    shareFile.name ===
      exportFilename(
        photo.file.name,
        selectedFormat(),
        selection.preset,
        selection.intensity,
      );
  const refresh = () => {
    controls.hidden = !photo;
    button.disabled = !photo || importing || Boolean(active) || !selection;
    button.setAttribute("aria-busy", String(Boolean(active)));
    share.hidden = !currentShare();
    prepareShare.hidden = !formatsShareable[selectedFormat()] || !share.hidden;
    prepareShare.disabled = button.disabled;
  };

  const clearDownload = () => {
    clearTimeout(releaseTimer);
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      resultUrl = undefined;
    }
    download.removeAttribute("href");
    shareFile = undefined;
    share.hidden = true;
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
    refresh();
  });

  share.addEventListener("click", async () => {
    const file = shareFile;
    if (!file || share.disabled || !currentShare()) return;
    share.disabled = true;
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (
        shareFile === file &&
        !(error instanceof DOMException && error.name === "AbortError")
      ) {
        status.textContent =
          "Não foi possível compartilhar. O arquivo continua disponível para download.";
      }
    } finally {
      share.disabled = false;
    }
  });

  const generate = async (downloadNow: boolean) => {
    if (!photo || importing || active || !selection) {
      return;
    }

    clearDownload();
    const snapshot = photo;
    const captured = selection;
    const capturedFormat = selectedFormat();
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
          format: capturedFormat,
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
        capturedFormat,
        captured.preset,
        captured.intensity,
      );
      if (formatsShareable[capturedFormat]) {
        const file = new File([blob], download.download, { type: blob.type });
        if (canShare(file)) {
          shareFile = file;
        }
      }
      downloadRegion.hidden = false;
      status.textContent = downloadNow
        ? "Foto pronta. Se o download não começar, use o link abaixo."
        : currentShare()
          ? "Foto pronta para compartilhar."
          : "Este arquivo está disponível para download.";
      releaseTimer = setTimeout(() => {
        clearDownload();
        status.textContent = "";
        refresh();
      }, 60_000);
      if (downloadNow) download.click();
      else if (currentShare()) {
        share.hidden = false;
        share.focus();
      } else download.focus();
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
  };
  button.addEventListener("click", () => void generate(true));
  prepareShare.addEventListener("click", () => void generate(false));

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
