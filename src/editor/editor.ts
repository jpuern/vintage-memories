import { PhotoImportError } from "../image/import-error";
import { imageLimits, mib } from "../image/limits";
import {
  type ImportedPhoto,
  importPhoto,
  releasePreview,
} from "../image/preview";
import { initializeExportControls } from "./export-controls";
import { initializeVintageControls } from "./vintage-controls";

const importMessages: Record<PhotoImportError["code"], string> = {
  empty: "O arquivo está vazio. Escolha outra foto.",
  size: `A foto excede o limite de ${imageLimits.maxFileBytes / mib} MiB. Escolha um arquivo menor.`,
  resolution: `A foto excede o limite de ${imageLimits.maxPixels / 1_000_000} megapixels. Escolha uma foto com resolução menor.`,
  unsupported: "Formato não suportado. Escolha uma foto JPEG, PNG ou WebP.",
  animated: "Imagens animadas não são compatíveis. Escolha uma foto estática.",
  invalid:
    "O arquivo parece estar incompleto ou danificado. Escolha outra foto.",
  decode: "Não foi possível abrir esta foto no navegador. Escolha outra foto.",
};

export function initializeEditor(): void {
  const input = document.querySelector<HTMLInputElement>("#photo-file");
  const chooseButton =
    document.querySelector<HTMLButtonElement>("#choose-photo");
  const removeButton =
    document.querySelector<HTMLButtonElement>("#remove-photo");
  const photoHeading = document.querySelector("#photo-heading");
  const photoPlaceholder =
    document.querySelector<HTMLElement>("#photo-placeholder");
  const preview = document.querySelector<HTMLElement>("#photo-preview");
  const fileStatus = document.querySelector("#file-status");
  const fileError = document.querySelector("#file-error");

  if (
    !input ||
    !chooseButton ||
    !removeButton ||
    !photoHeading ||
    !photoPlaceholder ||
    !preview ||
    !fileStatus ||
    !fileError
  ) {
    throw new Error("Controles do editor indisponíveis.");
  }

  const exportControls = initializeExportControls();
  const vintageControls = initializeVintageControls(
    preview,
    exportControls.setPreviewSettings,
  );
  let current: ImportedPhoto | undefined;
  let queued: File | undefined;
  let active: AbortController | undefined;

  const showState = (loading: boolean): void => {
    exportControls.setLoading(loading);
    const hasSelection = Boolean(current || loading);
    chooseButton.textContent = hasSelection ? "Trocar foto" : "Escolher foto";
    chooseButton.classList.toggle("secondary-button", hasSelection);
    removeButton.hidden = !hasSelection;
    photoHeading.textContent = current
      ? "Prévia da foto"
      : "Selecione uma foto";
    photoPlaceholder.hidden = Boolean(current);
    preview.hidden = !current;
    preview.setAttribute("aria-busy", String(loading));
    fileStatus.textContent = loading
      ? "Carregando foto…"
      : current
        ? `Foto selecionada: ${current.file.name}`
        : "";
  };

  const setPhoto = (next?: ImportedPhoto): void => {
    const previous = current;

    current = next;
    if (next) {
      next.canvas.setAttribute("role", "img");
      const { width, height } = next.originalSize;
      next.canvas.setAttribute(
        "aria-label",
        `Prévia da foto original, ${width} por ${height} pixels`,
      );
    }
    exportControls.setPhoto(next);
    vintageControls.setPhoto(next);
    if (previous) {
      releasePreview(previous.canvas);
    }
  };

  // Serialize decodes that the browser cannot cancel. Only the newest request stays queued.
  const processQueue = async (): Promise<void> => {
    if (active || !queued) {
      return;
    }
    const file = queued;
    queued = undefined;
    const controller = new AbortController();
    active = controller;

    try {
      const next = await importPhoto(file, controller.signal);
      if (controller.signal.aborted) {
        releasePreview(next.canvas);
      } else {
        setPhoto(next);
        showState(false);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        showState(false);
        fileError.textContent =
          importMessages[
            error instanceof PhotoImportError ? error.code : "decode"
          ];
      }
    } finally {
      active = undefined;
      if (queued) {
        void processQueue();
      }
    }
  };

  chooseButton.addEventListener("click", () => input.click());

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) {
      return;
    }

    queued = file;
    active?.abort();
    fileError.textContent = "";
    showState(true);
    void processQueue();
  });

  removeButton.addEventListener("click", () => {
    queued = undefined;
    active?.abort();
    setPhoto();
    fileError.textContent = "";
    showState(false);
    chooseButton.focus();
  });
}
