import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

test("compara quatro versões a 67% e exporta a mais recente", async ({
  page,
}) => {
  await page.goto("./?dev=1");
  await page
    .locator("input[type=file]")
    .setInputFiles(
      fileURLToPath(new URL("../fixtures/portrait-alpha.png", import.meta.url)),
    );
  const picker = page.getByRole("combobox", {
    name: "Filtro",
  });
  const slider = page.getByRole("slider");
  await expect(picker).toHaveValue("vintage-classic");
  await picker.selectOption("vintage-classic-v1");
  await slider.fill("67");
  let baseline: number[] | undefined;
  for (const [id, name] of [
    ["vintage-classic-v1", "Vintage Classic v1"],
    ["soft-vintage", "Soft Vintage"],
    ["classic-amber", "Classic Amber"],
    ["antique-print", "Antique Print"],
  ]) {
    await picker.selectOption(id ?? "");
    const canvas = page.getByRole("img", {
      name: `Prévia ${name}, intensidade 67%`,
    });
    await expect(canvas).toBeVisible();
    await expect(slider).toHaveValue("67");
    const sample = await canvas.evaluate((element: HTMLCanvasElement) =>
      Array.from(
        element
          .getContext("2d")
          ?.getImageData(0, 0, element.width, element.height).data ?? [],
      ),
    );
    if (!baseline) baseline = sample;
    else expect(sample).not.toEqual(baseline);
  }

  const target = page.getByRole("img", {
    name: "Prévia Antique Print, intensidade 67%",
  });
  await page
    .getByRole("combobox", { name: "Formato" })
    .selectOption("image/png");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Salvar foto" }).click(),
  ]);
  const file = await readFile(await download.path());
  const difference = await target.evaluate(
    async (canvas: HTMLCanvasElement, encoded) => {
      const data = Uint8Array.from(atob(encoded), (character) =>
        character.charCodeAt(0),
      );
      const bitmap = await createImageBitmap(
        new Blob([data], { type: "image/png" }),
      );
      const exportCanvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const source = canvas
        .getContext("2d")
        ?.getImageData(0, 0, canvas.width, canvas.height).data;
      const context = exportCanvas.getContext("2d");
      context?.drawImage(bitmap, 0, 0);
      bitmap.close();
      const exported = context?.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ).data;
      return source?.reduce(
        (total, value, index) =>
          total + Math.abs(value - (exported?.[index] ?? 0)),
        0,
      );
    },
    file.toString("base64"),
  );
  expect(difference).toBe(0);

  await picker.evaluate((element: HTMLSelectElement) => {
    for (const id of ["antique-print", "soft-vintage", "classic-amber"]) {
      element.value = id;
      element.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await expect(
    page.getByRole("img", { name: "Prévia Classic Amber, intensidade 67%" }),
  ).toBeVisible();
  await slider.fill("0");
  await expect(
    page.getByRole("img", { name: /Prévia da foto original/ }),
  ).toBeVisible();
});
