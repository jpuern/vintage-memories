import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const fixture = fileURLToPath(
  new URL("../fixtures/portrait-alpha.png", import.meta.url),
);

test("calibra, salva a foto com o identificador do JSON e restaura os ajustes", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#photo-file").setInputFiles(fixture);
  const picker = page.getByRole("combobox", {
    name: "Comparação experimental",
  });
  await expect(picker).toHaveValue("vintage-classic");
  await picker.selectOption("hybrid-reference-candidate");
  await expect(
    page.getByRole("img", { name: /Prévia Hybrid Reference Candidate/ }),
  ).toBeVisible();
  await picker.selectOption("calibration-lab");
  const panel = page.locator("#calibration");
  await expect(panel).toBeVisible();
  const picture = page.getByRole("img", { name: /Prévia Calibration Lab/ });
  const ready = async () => {
    await expect(picture).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Salvar foto" }),
    ).toBeEnabled();
  };
  await ready();
  const before = await picture.evaluate((canvas: HTMLCanvasElement) =>
    canvas.toDataURL(),
  );
  await panel.getByRole("slider", { name: "Temperatura âmbar" }).fill("-55");
  await panel.getByRole("checkbox", { name: "Papel fotográfico" }).uncheck();
  await expect(
    panel.getByRole("slider", { name: "Intensidade do papel" }),
  ).toBeDisabled();
  await page.locator("#vintage-intensity").fill("73");
  await ready();
  await expect(picture).toHaveAccessibleName(
    "Prévia Calibration Lab, intensidade 73%",
  );
  expect(
    await picture.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()),
  ).not.toBe(before);

  const [json] = await Promise.all([
    page.waitForEvent("download"),
    panel.getByRole("button", { name: "Exportar JSON" }).click(),
  ]);
  const configuration = await readFile(await json.path());
  expect(JSON.parse(configuration.toString())).toMatchObject({
    version: 1,
    intensity: 73,
    values: { amber: -55 },
    layers: { paper: false },
  });
  const fmt = page.getByRole("combobox", { name: "Formato" });
  await fmt.selectOption("image/png");
  const [photo] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Salvar foto" }).click(),
  ]);
  const suffix = json.suggestedFilename().replace(/\.json$/, "");
  expect(suffix).toMatch(/^calibration-lab-[0-9a-f]{12}-73$/);
  expect(photo.suggestedFilename()).toBe(`portrait-alpha-${suffix}.png`);
  const exported = (await readFile(await photo.path())).toString("base64");
  const pixels = await picture.evaluate(
    async (canvas: HTMLCanvasElement, base64) => {
      const data = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      const image = await createImageBitmap(
        new Blob([data], { type: "image/png" }),
      );
      const decoded = new OffscreenCanvas(image.width, image.height);
      const ctx = decoded.getContext("2d");
      ctx?.drawImage(image, 0, 0);
      image.close();
      return {
        preview: Array.from(
          canvas
            .getContext("2d")
            ?.getImageData(0, 0, canvas.width, canvas.height).data ?? [],
        ),
        exported: Array.from(
          ctx?.getImageData(0, 0, decoded.width, decoded.height).data ?? [],
        ),
      };
    },
    exported,
  );
  expect(pixels.exported).toEqual(pixels.preview);

  await page.getByRole("button", { name: "Original", exact: true }).click();
  await expect(
    page.getByRole("img", { name: /Prévia da foto original/ }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Restaurar calibração" }).click();
  await expect(
    panel.getByRole("slider", { name: "Temperatura âmbar" }),
  ).toHaveValue("0");
  await expect(
    panel.getByRole("checkbox", { name: "Papel fotográfico" }),
  ).toBeChecked();
  await expect(page.locator("#vintage-intensity")).toHaveValue("100");

  const importJson = async (buffer: Buffer) => {
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      panel.getByRole("button", { name: "Importar JSON" }).click(),
    ]);
    await chooser.setFiles({
      name: "calibracao.json",
      mimeType: "application/json",
      buffer,
    });
  };
  await importJson(configuration);
  await expect(
    panel.getByRole("slider", { name: "Temperatura âmbar" }),
  ).toHaveValue("-55");
  await expect(page.locator("#vintage-intensity")).toHaveValue("73");
  await ready();
  expect(
    await picture.evaluate((canvas: HTMLCanvasElement) =>
      Array.from(
        canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height)
          .data ?? [],
      ),
    ),
  ).toEqual(pixels.preview);
  await importJson(Buffer.from("{}"));
  await expect(panel.getByRole("status")).toContainText(
    "Configuração rejeitada",
  );
  await expect(
    panel.getByRole("slider", { name: "Temperatura âmbar" }),
  ).toHaveValue("-55");
});

test("compara ambos a 100% e restaura o acabamento final no laboratório", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#photo-file").setInputFiles(fixture);
  const picker = page.getByRole("combobox", {
    name: "Comparação experimental",
  });
  const finalName =
    "Prévia Vintage Classic — Final Candidate, intensidade 100%";
  const slider = page.locator("#vintage-intensity");
  const read = async (name: string) => {
    const canvas = page.getByRole("img", { name });
    await expect(canvas).toBeVisible();
    return canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  };
  await picker.selectOption("vintage-classic-final-candidate");
  await expect(slider).toHaveValue("100");
  const final = await read(finalName);
  await picker.selectOption("hybrid-reference-candidate");
  await expect(slider).toHaveValue("100");
  expect(
    await read("Prévia Hybrid Reference Candidate, intensidade 100%"),
  ).not.toBe(final);
  await picker.selectOption("calibration-lab");
  const panel = page.locator("#calibration");
  await panel.getByRole("button", { name: "Carregar Final Candidate" }).click();
  const labName = "Prévia Calibration Lab, intensidade 100%";
  expect(await read(labName)).toBe(final);
  const [json] = await Promise.all([
    page.waitForEvent("download"),
    panel.getByRole("button", { name: "Exportar JSON" }).click(),
  ]);
  const configuration = await readFile(await json.path());
  expect(JSON.parse(configuration.toString())).toMatchObject({
    version: 2,
    profile: "final",
    intensity: 100,
  });
  await panel.getByRole("checkbox", { name: "Abrasão das bordas" }).uncheck();
  expect(await read(labName)).not.toBe(final);
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    panel.getByRole("button", { name: "Importar JSON" }).click(),
  ]);
  await chooser.setFiles({
    buffer: configuration,
    name: "final.json",
    mimeType: "application/json",
  });
  await expect(panel.getByRole("status")).toContainText(
    "Configuração JSON aplicada",
  );
  expect(await read(labName)).toBe(final);
});
