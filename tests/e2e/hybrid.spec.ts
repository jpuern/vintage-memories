import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";

const fixture = fileURLToPath(
  new URL("../fixtures/portrait-alpha.png", import.meta.url),
);
const stages = [
  ["hybrid-lut", "LUT"],
  ["hybrid-grain", "LUT + grão"],
  ["hybrid-paper", "LUT + papel"],
  ["hybrid-full", "composição completa"],
] as const;

async function loadPhoto(page: Page) {
  await page.locator("input[type=file]").setInputFiles(fixture);
  await expect(
    page.getByRole("img", { name: "Prévia Vintage Classic, intensidade 100%" }),
  ).toBeVisible();
  await page.getByRole("slider").fill("85");
}

for (const [pack, idPrefix, title] of [
  ["sintético", "hybrid", "Hybrid"],
  ["autoral", "hybrid-authored", "Hybrid autoral"],
] as const) {
  test(`exibe as quatro etapas do pacote ${pack} e exporta a camada selecionada`, async ({
    page,
  }) => {
    await page.goto("./?dev=1");
    await loadPhoto(page);
    const picker = page.getByRole("combobox", {
      name: "Filtro",
    });
    await expect(picker).toHaveValue("vintage-classic");
    await page.getByRole("button", { name: "Original", exact: true }).click();
    await expect(
      page.getByRole("img", { name: /Prévia da foto original/ }),
    ).toBeVisible();
    let previous: number[] | undefined;
    for (const [id, label] of stages) {
      await picker.selectOption(id.replace("hybrid", idPrefix));
      const canvas = page.getByRole("img", {
        name: `Prévia ${title} · ${label}, intensidade 85%`,
      });
      await expect(canvas).toBeVisible();
      const pixels = await canvas.evaluate((element: HTMLCanvasElement) =>
        Array.from(
          element
            .getContext("2d")
            ?.getImageData(0, 0, element.width, element.height).data ?? [],
        ),
      );
      if (previous) expect(pixels).not.toEqual(previous);
      previous = pixels;
    }

    await page
      .getByRole("combobox", { name: "Formato" })
      .selectOption("image/png");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    const encoded = (await readFile(await download.path())).toString("base64");
    const exported = await page.evaluate(async (base64) => {
      const bytes = Uint8Array.from(atob(base64), (character) =>
        character.charCodeAt(0),
      );
      const image = await createImageBitmap(
        new Blob([bytes], { type: "image/png" }),
      );
      const canvas = new OffscreenCanvas(image.width, image.height);
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(image, 0, 0);
      image.close();
      return Array.from(
        ctx?.getImageData(0, 0, canvas.width, canvas.height).data ?? [],
      );
    }, encoded);
    expect(exported).toEqual(previous);
  });
}

test("reabre o build e processa uma foto híbrida sem rede após cache completo", async ({
  page,
  context,
}) => {
  await page.goto("./?dev=1");
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await expect(page.locator("html")).toHaveAttribute(
    "data-offline-dev",
    "true",
  );
  await context.setOffline(true);
  try {
    await page.reload();
    await loadPhoto(page);
    await page
      .getByRole("combobox", { name: "Filtro" })
      .selectOption("hybrid-authored-full");
    await expect(
      page.getByRole("img", {
        name: "Prévia Hybrid autoral · composição completa, intensidade 85%",
      }),
    ).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toBe(
      "portrait-alpha-hybrid-autoral-full-85.jpg",
    );
    await page
      .getByRole("combobox", { name: "Filtro" })
      .selectOption("hybrid-reference-candidate");
    await expect(
      page.getByRole("img", {
        name: "Prévia Hybrid Reference Candidate, intensidade 85%",
      }),
    ).toBeVisible();
    const [candidate] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    expect(await candidate.failure()).toBeNull();
    expect(candidate.suggestedFilename()).toBe(
      "portrait-alpha-hybrid-reference-candidate-85.jpg",
    );
    await page
      .getByRole("combobox", { name: "Filtro" })
      .selectOption("vintage-classic-final-candidate");
    await expect(
      page.getByRole("img", {
        name: "Prévia Vintage Classic — Final Candidate, intensidade 100%",
      }),
    ).toBeVisible();
    const [final] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    expect(await final.failure()).toBeNull();
    expect(final.suggestedFilename()).toBe(
      "portrait-alpha-vintage-classic-final-candidate-100.jpg",
    );
  } finally {
    await context.setOffline(false);
  }
});
