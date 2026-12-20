import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { inspectPhoto } from "../../src/image/inspect-photo.ts";

const fixture = fileURLToPath(
  new URL("../fixtures/portrait-alpha.png", import.meta.url),
);

async function pixels(canvas: Locator) {
  return canvas.evaluate((element: HTMLCanvasElement) =>
    Array.from(
      element
        .getContext("2d")
        ?.getImageData(0, 0, element.width, element.height).data ?? [],
    ),
  );
}

async function pngPixels(page: Page, bytes: Buffer) {
  return page.evaluate(async (base64) => {
    const encoded = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    const bitmap = await createImageBitmap(
      new Blob([encoded], { type: "image/png" }),
    );
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(bitmap, 0, 0);
    bitmap.close();
    return Array.from(
      ctx?.getImageData(0, 0, canvas.width, canvas.height).data ?? [],
    );
  }, bytes.toString("base64"));
}

test("lista apenas os seis filtros e exporta cada prévia com o nome do catálogo", async ({
  page,
}) => {
  await page.goto("./");
  await page.locator("#photo-file").setInputFiles(fixture);
  const gallery = page.getByRole("radiogroup", { name: "Filtros" });
  const options = [
    ["vintage-classic", "Vintage Classic"],
    ["kodak-1970", "Kodak 1970"],
    ["polaroid", "Polaroid"],
    ["retro-1990", "Retro 1990"],
    ["classic-black-and-white", "Classic Black & White"],
    ["cinematic-vintage", "Cinematic Vintage"],
  ];
  await expect(
    gallery.getByRole("radio", { name: "Vintage Classic" }),
  ).toBeChecked();
  const listed = await gallery
    .getByRole("radio")
    .evaluateAll((nodes: HTMLInputElement[]) =>
      nodes.map((node) => [node.value, node.labels?.[0]?.textContent]),
    );
  expect(listed).toEqual(options);
  await expect(page.getByText("Controles de calibração")).toBeHidden();

  const slider = page.getByRole("slider", { name: "Intensidade", exact: true });
  const save = page.getByRole("button", { name: "Salvar foto" });
  await page
    .getByRole("combobox", { name: "Formato" })
    .selectOption("image/png");
  const fingerprints = new Set();
  for (const [id, name] of options) {
    await gallery.getByRole("radio", { name }).check();
    const preview = page.getByRole("img", {
      name: `Prévia ${name}, intensidade 100%`,
    });
    await expect(preview).toBeVisible();
    await expect(slider).toHaveValue("100");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      save.click(),
    ]);
    expect(download.suggestedFilename()).toBe(`portrait-alpha-${id}-100.png`);
    const result = await readFile(await download.path());
    expect(await inspectPhoto(new Blob([result]))).toMatchObject({
      width: 48,
      height: 72,
      orientation: 1,
    });
    expect(result.includes(Buffer.from("eXIf"))).toBe(false);
    const rendered = await pixels(preview);
    const decoded = await pngPixels(page, result);
    expect(decoded).toHaveLength(rendered.length);
    // The browser may round a color channel by one after encoding and
    // decoding premultiplied alpha. Alpha and opaque pixels stay exact.
    const mismatches = decoded.flatMap((channel, index) => {
      const alpha = rendered[(index & ~3) + 3] ?? 0;
      const tolerance = index % 4 !== 3 && alpha > 0 && alpha < 255 ? 1 : 0;
      return Math.abs(channel - (rendered[index] ?? 0)) > tolerance
        ? [index]
        : [];
    });
    expect(mismatches, name).toEqual([]);
    fingerprints.add(rendered.join(","));
  }
  expect(fingerprints.size).toBe(6);
});

test("Polaroid acomoda os quatro cantos dentro do papel e conserva transparência", async ({
  page,
}) => {
  await page.goto("./");
  const source = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(200, 300);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível.");
    ctx.fillStyle = "#212121";
    ctx.fillRect(0, 0, 200, 300);
    for (const [color, x, y] of [
      ["#f44336", 0, 0],
      ["#15b761", 170, 0],
      ["#245ee9", 0, 270],
      ["#ecc93a", 170, 270],
    ] as const) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 30, 30);
    }
    ctx.clearRect(70, 110, 60, 80);
    return Array.from(
      new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer()),
    );
  });
  await page.locator("#photo-file").setInputFiles({
    name: "marcadores.png",
    mimeType: "image/png",
    buffer: Buffer.from(source),
  });
  await page.getByRole("radio", { name: "Polaroid" }).check();
  const framed = page.getByRole("img", {
    name: "Prévia Polaroid, intensidade 100%",
  });
  await expect(framed).toBeVisible();
  const samples = await framed.evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    return [
      [1, 1],
      [22, 20],
      [177, 20],
      [22, 260],
      [177, 260],
      [100, 140],
      [100, 290],
    ].map(([x, y]) =>
      Array.from(ctx?.getImageData(x ?? 0, y ?? 0, 1, 1).data ?? []),
    );
  });
  expect(samples[0]).toEqual([248, 245, 237, 255]);
  expect(samples[6]).toEqual(samples[0]);
  expect(samples[5]?.[3]).toBe(0);
  const [red, green, blue, yellow] = samples.slice(1, 5).map(([r, g, b, a]) => {
    expect(a).toBe(255);
    return [r ?? 0, g ?? 0, b ?? 0] as const;
  });
  expect(red?.[0]).toBeGreaterThan((red?.[1] ?? 0) + 45);
  expect(green?.[1]).toBeGreaterThan((green?.[0] ?? 0) + 35);
  expect(blue?.[2]).toBeGreaterThan((blue?.[0] ?? 0) + 45);
  expect(yellow?.[1]).toBeGreaterThan((yellow?.[2] ?? 0) + 45);

  await page
    .getByRole("slider", { name: "Intensidade", exact: true })
    .fill("0");
  const original = page.getByRole("img", { name: /Prévia da foto original/ });
  await expect(original).toBeVisible();
  expect(await pixels(original)).toEqual(
    await pngPixels(page, Buffer.from(source)),
  );
  await page.getByRole("button", { name: "Restaurar padrão" }).click();
  await expect(framed).toBeVisible();
});

test("seleciona e exporta a Polaroid no catálogo offline", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  try {
    await page.reload();
    await page.locator("#photo-file").setInputFiles(fixture);
    await page.getByRole("radio", { name: "Polaroid" }).check();
    await expect(
      page.getByRole("img", { name: "Prévia Polaroid, intensidade 100%" }),
    ).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toBe(
      "portrait-alpha-polaroid-100.jpg",
    );
  } finally {
    await context.setOffline(false);
  }
});

test("compara e exporta os três baselines no modo de desenvolvimento", async ({
  page,
}) => {
  await page.goto("./?dev=1");
  await page.locator("#photo-file").setInputFiles(fixture);
  const picker = page.getByRole("combobox", { name: "Filtro" });
  const versions = [
    ["kodak-1970", "Kodak 1970"],
    ["retro-1990", "Retro 1990"],
    ["cinematic-vintage", "Cinematic Vintage"],
  ] as const;
  for (const [id, name] of versions) {
    await picker.selectOption(id);
    const current = page.getByRole("img", {
      name: `Prévia ${name}, intensidade 100%`,
    });
    await expect(current).toBeVisible();
    const refined = await pixels(current);
    await picker.selectOption(`${id}-v1`);
    const baseline = page.getByRole("img", {
      name: `Prévia ${name} v1, intensidade 100%`,
    });
    await expect(baseline).toBeVisible();
    expect(await pixels(baseline)).not.toEqual(refined);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toBe(
      `portrait-alpha-${id}-v1-100.jpg`,
    );
  }
});
