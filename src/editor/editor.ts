import { imageLimits, mib } from "../image/limits";

export function initializeEditor(): void {
  const input = document.querySelector<HTMLInputElement>("#photo-file");
  const chooseButton =
    document.querySelector<HTMLButtonElement>("#choose-photo");
  const removeButton =
    document.querySelector<HTMLButtonElement>("#remove-photo");
  const fileStatus = document.querySelector("#file-status");
  const fileError = document.querySelector("#file-error");

  if (!input || !chooseButton || !removeButton || !fileStatus || !fileError) {
    throw new Error("Controles do editor indisponíveis.");
  }

  const selectPhoto = (file: File | undefined): void => {
    chooseButton.textContent = file ? "Trocar foto" : "Escolher foto";
    removeButton.hidden = !file;
    fileStatus.textContent = file ? `Foto selecionada: ${file.name}` : "";
    fileError.textContent = "";
  };

  chooseButton.addEventListener("click", () => input.click());

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    input.value = "";

    if (!file) {
      return;
    }

    if (file.size === 0) {
      fileError.textContent = "O arquivo está vazio. Escolha outra foto.";
      return;
    }

    if (file.size > imageLimits.maxFileBytes) {
      const maxMiB = imageLimits.maxFileBytes / mib;
      fileError.textContent = `A foto excede o limite de ${maxMiB} MiB. Escolha um arquivo menor.`;
      return;
    }

    selectPhoto(file);
  });

  removeButton.addEventListener("click", () => {
    selectPhoto(undefined);
    chooseButton.focus();
  });
}
