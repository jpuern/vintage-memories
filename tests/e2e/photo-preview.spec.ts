import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

async function fixture(
  name: string,
  alias = name,
  mimeType = "application/octet-stream",
) {
  return {
    name: alias,
    mimeType,
    buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)),
  };
}

async function readPreview(page: Page) {
  await page.getByRole("button", { name: "Original", exact: true }).click();
  const canvas = page.getByRole("img", { name: /Prévia da foto original/ });
  await expect(canvas).toBeVisible();
  return canvas.evaluate((element: HTMLCanvasElement) => {
    const { width, height } = element;
    const context = element.getContext("2d");
    if (!context) {
      throw new Error("Canvas indisponível.");
    }
    return {
      width,
      height,
      pixels: [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ].map(([u = 0, v = 0]) =>
        Array.from(
          context.getImageData(
            Math.floor(width * u),
            Math.floor(height * v),
            1,
            1,
          ).data,
        ),
      ),
    };
  });
}

const colors = [
  [221, 51, 51, 255],
  [36, 179, 75, 255],
  [52, 92, 221, 255],
  [230, 195, 50, 255],
];

function expectQuadrants(pixels: number[][], expected: number[]) {
  for (const [index, color] of expected.entries()) {
    const actual = pixels[index];
    if (!actual) {
      throw new Error("Quadrante ausente.");
    }
    for (const [channel, value] of (colors[color] ?? []).entries()) {
      expect(
        Math.abs((actual[channel] ?? Infinity) - value),
      ).toBeLessThanOrEqual(12);
    }
  }
}

test("renderiza as oito orientações EXIF JPEG e verifica a posição dos pixels", async ({
  page,
}) => {
  const quadrants = [
    [0, 1, 2, 3],
    [1, 0, 3, 2],
    [3, 2, 1, 0],
    [2, 3, 0, 1],
    [0, 2, 1, 3],
    [2, 0, 3, 1],
    [3, 1, 2, 0],
    [1, 3, 0, 2],
  ];
  await page.goto("./");
  for (const [index, expected] of quadrants.entries()) {
    const name = `orientation-${index + 1}.jpg`;
    await page.locator("input[type=file]").setInputFiles(await fixture(name));
    await expect(page.locator("#file-status")).toContainText(name);
    const result = await readPreview(page);
    expect([result.width, result.height]).toEqual(
      index >= 4 ? [64, 96] : [96, 64],
    );
    expectQuadrants(result.pixels, expected);
  }
});

test("usa o conteúdo quando extensão e MIME estão errados e mantém o alfa do PNG", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .locator("input[type=file]")
    .setInputFiles(
      await fixture("portrait-alpha.png", "retrato.jpg", "image/jpeg"),
    );
  await expect(page.locator("#file-status")).toContainText("retrato.jpg");
  const result = await readPreview(page);
  expect([result.width, result.height]).toEqual([48, 72]);
  expect(result.pixels[3]).toEqual([0, 0, 0, 0]);
  expectQuadrants(result.pixels, [0, 1, 2]);
});

test("decodifica WebP quadrado e aplica EXIF em PNG e WebP", async ({
  page,
}) => {
  await page.goto("./");
  const input = page.locator("input[type=file]");

  for (const [name, width, height, quadrants] of [
    ["square.webp", 64, 64, [0, 1, 2, 3]],
    ["oriented.png", 64, 96, [2, 0, 3, 1]],
    ["oriented.webp", 64, 96, [3, 1, 2, 0]],
  ] as const) {
    await input.setInputFiles(await fixture(name));
    await expect(page.locator("#file-status")).toContainText(name);
    const result = await readPreview(page);
    expect([result.width, result.height]).toEqual([width, height]);
    expectQuadrants(result.pixels, [...quadrants]);
  }
});

test("exibe erros específicos para animação, arquivo incompleto, formato e falha nativa", async ({
  page,
}) => {
  await page.goto("./");
  const input = page.locator("input[type=file]");
  await input.setInputFiles(await fixture("square.webp"));
  await page.getByRole("button", { name: "Original", exact: true }).click();
  const canvas = page.getByRole("img", { name: /Prévia da foto original/ });
  await expect(canvas).toBeVisible();

  await input.setInputFiles(await fixture("animated.webp"));
  await expect(page.getByRole("alert")).toContainText("Imagens animadas");

  const jpeg = await fixture("orientation-1.jpg");
  await input.setInputFiles({ ...jpeg, buffer: jpeg.buffer.subarray(0, -2) });
  await expect(page.getByRole("alert")).toContainText(
    "incompleto ou danificado",
  );

  await input.setInputFiles({
    name: "arquivo.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("texto"),
  });
  await expect(page.getByRole("alert")).toContainText("Formato não suportado");

  await input.setInputFiles(await fixture("invalid-deflate.png"));
  await expect(page.getByRole("alert")).toContainText(
    "Não foi possível abrir esta foto",
  );
  await expect(page.locator("#file-status")).toContainText("square.webp");
  await expect(canvas).toBeVisible();
});

test("rejeita resoluções e tamanhos acima dos limites com mensagens recuperáveis", async ({
  page,
}) => {
  await page.goto("./");
  const input = page.locator("input[type=file]");
  const oversized = await fixture("portrait-alpha.png");
  oversized.buffer.writeUInt32BE(6001, 16);
  oversized.buffer.writeUInt32BE(4000, 20);
  await input.setInputFiles(oversized);
  await expect(page.getByRole("alert")).toContainText("24 megapixels");

  await input.evaluate((element: HTMLInputElement) => {
    const megabyte = new Blob([new Uint8Array(1024 * 1024)]);
    const parts = Array.from({ length: 65 }, () => megabyte);
    const files = new DataTransfer();
    files.items.add(new File(parts, "grande.png", { type: "image/png" }));
    element.files = files.files;
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(page.getByRole("alert")).toContainText("64 MiB");
  await expect(
    page.getByRole("button", { name: "Escolher foto" }),
  ).toBeEnabled();
});

test("descarta requisições antigas e permite remover durante a decodificação", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const decode = window.createImageBitmap;
    let calls = 0;
    window.createImageBitmap = async (
      source: ImageBitmapSource,
      options?: ImageBitmapOptions,
    ) => {
      calls++;
      document.documentElement.dataset.decodeCalls = String(calls);
      if (calls === 1 || calls === 3) {
        await new Promise<void>((resolve) => {
          window.addEventListener("release-test-decode", () => resolve(), {
            once: true,
          });
        });
      }
      const bitmap = await decode(source, options);
      const close = bitmap.close.bind(bitmap);
      bitmap.close = () => {
        document.documentElement.dataset.lastClosed = String(calls);
        close();
      };
      return bitmap;
    };
  });

  await page.goto("./");
  const input = page.locator("input[type=file]");
  const root = page.locator("html");
  await input.setInputFiles(await fixture("orientation-6.jpg"));
  await expect(root).toHaveAttribute("data-decode-calls", "1");
  await expect(page.locator("#file-status")).toHaveText("Carregando foto…");
  await input.setInputFiles(await fixture("portrait-alpha.png"));
  await input.setInputFiles(await fixture("square.webp"));
  await expect(root).toHaveAttribute("data-decode-calls", "1");

  await page.evaluate(() =>
    window.dispatchEvent(new Event("release-test-decode")),
  );
  await expect(page.locator("#file-status")).toContainText("square.webp");
  await expect(root).toHaveAttribute("data-decode-calls", "2");
  await expect(root).toHaveAttribute("data-last-closed", "2");

  await input.setInputFiles(await fixture("oriented.png"));
  await expect(root).toHaveAttribute("data-decode-calls", "3");
  await page.getByRole("button", { name: "Voltar à tela inicial" }).click();
  await expect(page.locator("#file-status")).toBeEmpty();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("release-test-decode")),
  );
  await expect(root).toHaveAttribute("data-last-closed", "3");
  await expect(
    page.getByRole("img", { name: /Prévia da foto original/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Escolher foto" }),
  ).toBeFocused();
});

test("usa Image como fallback e revoga a URL local após orientar a foto", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "createImageBitmap", { value: undefined });
    const revoke = URL.revokeObjectURL;
    URL.revokeObjectURL = (url) => {
      document.documentElement.dataset.blobRevoked = String(
        url.startsWith("blob:"),
      );
      revoke(url);
    };
  });
  await page.goto("./");
  await page
    .locator("input[type=file]")
    .setInputFiles(await fixture("orientation-7.jpg"));
  const result = await readPreview(page);
  expect([result.width, result.height]).toEqual([64, 96]);
  expectQuadrants(result.pixels, [3, 1, 2, 0]);
  await expect(page.locator("html")).toHaveAttribute(
    "data-blob-revoked",
    "true",
  );
});

test("reduz a prévia sem alterar a proporção nem informar dimensões falsas no celular", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("./");
  await page
    .locator("input[type=file]")
    .evaluate(async (element: HTMLInputElement) => {
      const canvas = document.createElement("canvas");
      canvas.width = 2000;
      canvas.height = 1000;
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) =>
            result
              ? resolve(result)
              : reject(new Error("Falha ao gerar fixture.")),
          "image/jpeg",
        );
      });
      const files = new DataTransfer();
      files.items.add(new File([blob], "grande.jpg", { type: "image/jpeg" }));
      element.files = files.files;
      element.dispatchEvent(new Event("change", { bubbles: true }));
    });
  await page.getByRole("button", { name: "Original", exact: true }).click();
  const canvas = page.getByRole("img", {
    name: "Prévia da foto original, 2000 por 1000 pixels",
  });
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("width", "1280");
  await expect(canvas).toHaveAttribute("height", "640");
  const rendered = await canvas.boundingBox();
  expect(rendered).not.toBeNull();
  expect((rendered?.width ?? 0) / (rendered?.height ?? 1)).toBeCloseTo(2, 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
