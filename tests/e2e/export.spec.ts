import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { inspectPhoto } from "../../src/image/inspect-photo.ts";

function fixture(name: string) {
  return fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));
}

async function pick(page: Page, name: string) {
  await page.locator("input[type=file]").setInputFiles(fixture(name));
  await expect(page.getByRole("button", { name: "Salvar foto" })).toBeEnabled();
}

async function save(page: Page, button: Locator) {
  const pending = page.waitForEvent("download");
  await button.click();
  const download = await pending;
  expect(await download.failure()).toBeNull();
  const path = await download.path();
  const bytes = await readFile(path);
  const metadata = await inspectPhoto(new Blob([bytes]));
  return { name: download.suggestedFilename(), bytes, metadata };
}

async function sampleFile(page: Page, bytes: Buffer, mime: string) {
  return page.evaluate(
    async ({ data, type }) => {
      const blob = new Blob(
        [Uint8Array.from(atob(data), (value) => value.charCodeAt(0))],
        { type },
      );
      const bitmap = await createImageBitmap(blob);
      try {
        const canvas = document.createElement("canvas");
        const { width, height } = bitmap;
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Canvas de teste indisponível.");
        }
        context.drawImage(bitmap, 0, 0);
        return [
          [0.25, 0.25],
          [0.75, 0.25],
          [0.25, 0.75],
          [0.75, 0.75],
        ].map(([x = 0, y = 0]) =>
          Array.from(
            context.getImageData(
              Math.floor(width * x),
              Math.floor(height * y),
              1,
              1,
            ).data,
          ),
        );
      } finally {
        bitmap.close();
      }
    },
    { data: bytes.toString("base64"), type: mime },
  );
}

test("baixa JPEG por padrão, normaliza EXIF e remove o bloco GPS do arquivo gerado", async ({
  page,
}) => {
  await page.goto("/");
  await pick(page, "gps-oriented.jpg");
  const format = page.getByRole("combobox", { name: "Formato" });
  await expect(format).toHaveValue("image/jpeg");
  await page.getByRole("slider").fill("0");
  const original = await readFile(fixture("gps-oriented.jpg"));
  expect(original.includes(Buffer.from("Exif\0\0"))).toBe(true);
  expect(
    original.includes(Buffer.from("4d4d002a", "hex")) ||
      original.includes(Buffer.from("49492a00", "hex")),
  ).toBe(true);
  expect(
    original.includes(Buffer.from("88250004", "hex")) ||
      original.includes(Buffer.from("25880400", "hex")),
  ).toBe(true);
  expect((await inspectPhoto(new Blob([original]))).orientation).toBe(6);

  const result = await save(
    page,
    page.getByRole("button", { name: "Salvar foto" }),
  );
  expect(result.name).toBe("gps-oriented-vintage-classic-0.jpg");
  expect(result.metadata.mime).toBe("image/jpeg");
  expect([
    result.metadata.width,
    result.metadata.height,
    result.metadata.orientation,
  ]).toEqual([64, 96, 1]);
  expect(result.bytes.includes(Buffer.from("Exif\0\0"))).toBe(false);
  const [blue, red, yellow, green] = await sampleFile(
    page,
    result.bytes,
    result.metadata.mime,
  );
  expect(blue?.[2]).toBeGreaterThan(185);
  expect(red?.[0]).toBeGreaterThan(185);
  expect(yellow?.[1]).toBeGreaterThan(155);
  expect(green?.[1]).toBeGreaterThan(150);
});

test("preserva alfa no PNG e usa branco para transparência no JPEG", async ({
  page,
}) => {
  await page.goto("/");
  await pick(page, "portrait-alpha.png");
  const format = page.getByRole("combobox", { name: "Formato" });
  const button = page.getByRole("button", { name: "Salvar foto" });
  await format.selectOption("image/png");
  const png = await save(page, button);
  expect(png.name).toBe("portrait-alpha-vintage-classic-100.png");
  expect(png.metadata.mime).toBe("image/png");
  expect([png.metadata.width, png.metadata.height]).toEqual([48, 72]);
  expect((await sampleFile(page, png.bytes, "image/png"))[3]).toEqual([
    0, 0, 0, 0,
  ]);

  await format.selectOption("image/jpeg");
  const jpeg = await save(page, button);
  const white = (await sampleFile(page, jpeg.bytes, "image/jpeg"))[3];
  expect(white?.[3]).toBe(255);
  for (const channel of white?.slice(0, 3) ?? []) {
    expect(channel).toBeGreaterThanOrEqual(248);
  }
});

test("reprocessa os pixels da fonte e mantém o aspecto da prévia em intensidades distintas", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("input[type=file]")
    .evaluate(async (input: HTMLInputElement) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1800;
      canvas.height = 1200;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas indisponível.");
      }
      const gradient = ctx.createLinearGradient(0, 0, 1800, 1200);
      gradient.addColorStop(0, "#333929");
      gradient.addColorStop(0.57, "#9aaeb6");
      gradient.addColorStop(1, "#f9efd3");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1800, 1200);
      // Alternating source pixels that cannot be reconstructed from a 1280px preview.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(200, 850, 1400, 20);
      ctx.fillStyle = "#000000";
      for (let x = 200; x < 1600; x += 2) {
        ctx.fillRect(x, 850, 1, 20);
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((result) =>
          result ? resolve(result) : reject(new Error("Fixture inválida.")),
        ),
      );
      const transfer = new DataTransfer();
      transfer.items.add(
        new File([blob], "paisagem.png", { type: "image/png" }),
      );
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  const format = page.getByRole("combobox", { name: "Formato" });
  const slider = page.getByRole("slider");
  const button = page.getByRole("button", { name: "Salvar foto" });
  await format.selectOption("image/png");

  for (const amount of [0, 45, 100]) {
    await slider.fill(String(amount));
    const preview = page.getByRole("img", {
      name:
        amount === 0
          ? /Prévia da foto original/
          : `Prévia Vintage Classic, intensidade ${amount}%`,
    });
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute("width", "1280");
    const result = await save(page, button);
    expect([result.metadata.width, result.metadata.height]).toEqual([
      1800, 1200,
    ]);
    const metrics = await preview.evaluate(
      async (element: HTMLCanvasElement, data) => {
        const bitmap = await createImageBitmap(
          new Blob(
            [Uint8Array.from(atob(data), (value) => value.charCodeAt(0))],
            { type: "image/png" },
          ),
        );
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const full = canvas.getContext("2d");
        const shown = element.getContext("2d");
        if (!full || !shown) {
          throw new Error("Canvas de comparação indisponível.");
        }
        full.drawImage(bitmap, 0, 0);
        const stripe = full.getImageData(400, 859, 2, 1).data;
        canvas.width = element.width;
        canvas.height = element.height;
        full.imageSmoothingQuality = "high";
        full.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const a = shown.getImageData(0, 0, canvas.width, canvas.height).data;
        const b = full.getImageData(0, 0, canvas.width, canvas.height).data;
        let distance = 0;
        for (let i = 0; i < a.length; i += 4) {
          for (let channel = 0; channel < 3; channel++) {
            distance += Math.abs((a[i + channel] ?? 0) - (b[i + channel] ?? 0));
          }
        }
        return {
          stripe: Math.abs((stripe[0] ?? 0) - (stripe[4] ?? 0)),
          mean: distance / (3 * canvas.width * canvas.height),
        };
      },
      result.bytes.toString("base64"),
    );
    expect(metrics.stripe).toBeGreaterThan(amount === 0 ? 250 : 155);
    expect(metrics.mean).toBeLessThan(3);
  }
});

test("bloqueia cliques duplicados e usa o formato escolhido no início", async ({
  page,
}) => {
  await holdExportWorker(page);
  await page.goto("/");
  await pick(page, "portrait-alpha.png");
  const button = page.getByRole("button", { name: "Salvar foto" });
  const pending = page.waitForEvent("download");
  await button.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-export-requests",
    "1",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-export-selection",
    "vintage-classic:100:image/jpeg",
  );
  await expect(button).toBeDisabled();
  await button.dispatchEvent("click");
  await page
    .getByRole("combobox", { name: "Formato" })
    .selectOption("image/png");
  await page
    .getByRole("combobox", { name: "Filtro" })
    .selectOption("kodak-1970");
  await page.getByRole("slider").fill("0");
  await page.evaluate(() => window.dispatchEvent(new Event("release-export")));
  const download = await pending;
  expect(download.suggestedFilename()).toBe(
    "portrait-alpha-vintage-classic-100.jpg",
  );
  const captured = await readFile(await download.path());
  expect(await inspectPhoto(new Blob([captured]))).toMatchObject({
    mime: "image/jpeg",
    width: 48,
    height: 72,
  });
  expect(await download.failure()).toBeNull();
  await expect(page.locator("html")).toHaveAttribute(
    "data-export-requests",
    "1",
  );
  await expect(button).toBeEnabled();
});

test("cancela a exportação ao trocar ou remover a foto", async ({ page }) => {
  await holdExportWorker(page);
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.goto("/");
  await pick(page, "portrait-alpha.png");
  const button = page.getByRole("button", { name: "Salvar foto" });
  await button.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-export-requests",
    "1",
  );
  await pick(page, "square.webp");
  await expect(page.locator("html")).toHaveAttribute(
    "data-exports-terminated",
    "1",
  );

  await button.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-export-requests",
    "2",
  );
  await page.getByRole("button", { name: "Remover foto" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-exports-terminated",
    "2",
  );
  await page.evaluate(() => window.dispatchEvent(new Event("release-export")));
  await expect(button).toBeHidden();
  expect(downloads).toEqual([]);
});

test("informa erro de codificação e permite nova tentativa sem Worker", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "Worker", { value: undefined });
    const encode = HTMLCanvasElement.prototype.toBlob;
    let attempts = 0;
    HTMLCanvasElement.prototype.toBlob = function (cb, type, quality) {
      if (++attempts === 1) {
        cb(null);
      } else {
        encode.call(this, cb, type, quality);
      }
    };
  });
  await page.goto("/");
  await pick(page, "portrait-alpha.png");
  const button = page.getByRole("button", { name: "Salvar foto" });
  await button.click();
  await expect(page.locator("#export-status")).toContainText(
    "Não foi possível salvar",
  );
  await expect(button).toBeEnabled();
  const result = await save(page, button);
  expect(result.metadata.mime).toBe("image/jpeg");
  expect(
    await page
      .getByRole("link", { name: "Baixar arquivo" })
      .getAttribute("href"),
  ).toMatch(/^blob:/);
});

async function holdExportWorker(page: Page) {
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const terminate = Worker.prototype.terminate;
    const exports = new WeakSet<Worker>();
    let requests = 0;
    let terminated = 0;
    Worker.prototype.postMessage = function (
      data: { format?: string; intensity?: number; preset?: { id: string } },
      options?: Transferable[] | StructuredSerializeOptions,
    ) {
      if (!data.format) {
        Reflect.apply(post, this, [data, options]);
        return;
      }
      exports.add(this);
      document.documentElement.dataset.exportRequests = String(++requests);
      document.documentElement.dataset.exportSelection = `${data.preset?.id}:${data.intensity}:${data.format}`;
      window.addEventListener(
        "release-export",
        () => Reflect.apply(post, this, [data, options]),
        { once: true },
      );
    };
    Worker.prototype.terminate = function () {
      if (exports.has(this)) {
        document.documentElement.dataset.exportsTerminated = String(
          ++terminated,
        );
      }
      terminate.call(this);
    };
  });
}
