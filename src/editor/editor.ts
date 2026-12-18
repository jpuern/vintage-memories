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
  const replaceButton =
    document.querySelector<HTMLButtonElement>("#replace-photo");
  const removeButton =
    document.querySelector<HTMLButtonElement>("#remove-photo");
  const cancelImport =
    document.querySelector<HTMLButtonElement>("#cancel-import");
  const home = document.querySelector<HTMLElement>("#home-screen");
  const workspace = document.querySelector<HTMLElement>("#editor-screen");
  const photoHeading = document.querySelector<HTMLElement>("#photo-heading");
  const photoName = document.querySelector("#photo-name");
  const photoDimensions = document.querySelector("#photo-dimensions");
  const notices = document.querySelector("#notices");
  const homeNotices = document.querySelector("#home-notices");
  const editorNotices = document.querySelector("#editor-notices");
  const preview = document.querySelector<HTMLElement>("#photo-preview");
  const fileStatus = document.querySelector("#file-status");
  const fileError = document.querySelector("#file-error");

  if (
    !input ||
    !chooseButton ||
    !replaceButton ||
    !removeButton ||
    !cancelImport ||
    !home ||
    !workspace ||
    !photoHeading ||
    !photoName ||
    !photoDimensions ||
    !notices ||
    !homeNotices ||
    !editorNotices ||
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
    home.hidden = Boolean(current);
    workspace.hidden = !current;
    replaceButton.hidden = !current;
    removeButton.hidden = !current;
    cancelImport.hidden = Boolean(current) || !loading;
    const container = current ? editorNotices : homeNotices;
    if (notices.parentElement !== container) container.append(notices);
    preview.setAttribute("aria-busy", String(loading));
    fileStatus.toggleAttribute("data-loading", loading);
    photoName.textContent = current?.file.name ?? "";
    photoDimensions.textContent = current
      ? `${current.originalSize.width} × ${current.originalSize.height}`
      : "";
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
        const entering = !current;
        setPhoto(next);
        showState(false);
        if (entering) {
          window.scrollTo(0, 0);
          photoHeading.focus({ preventScroll: true });
        }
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
  replaceButton.addEventListener("click", () => input.click());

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

  const leave = () => {
    queued = undefined;
    active?.abort();
    setPhoto();
    fileError.textContent = "";
    showState(false);
    window.scrollTo(0, 0);
    chooseButton.focus();
  };
  removeButton.addEventListener("click", leave);
  cancelImport.addEventListener("click", leave);
  showState(false);
}
