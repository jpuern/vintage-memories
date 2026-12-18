import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";

const portrait = fileURLToPath(
  new URL("../fixtures/portrait-alpha.png", import.meta.url),
);

async function openViewer(page: Page) {
  await page.getByRole("button", { name: "Ampliar foto" }).click();
  const dialog = page.getByRole("dialog", { name: "Visualizar foto" });
  await expect(dialog).toBeVisible();
  return dialog;
}

const transform = (page: Page) =>
  page.locator("#viewer-image").evaluate((element) => {
    const value = new DOMMatrix(getComputedStyle(element).transform);
    return { x: value.m41, y: value.m42, scale: value.a };
  });

test("entra pelo teclado, desloca, mantém o enquadramento ao comparar e devolve o foco", async ({
  page,
}) => {
  await page.goto("./");
  await page.locator("#photo-file").setInputFiles(portrait);
  const launcher = page.getByRole("button", { name: "Ampliar foto" });
  await expect(launcher).toBeEnabled();
  await launcher.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Visualizar foto" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Fechar visualizador" }),
  ).toBeFocused();
  await expect(
    dialog.getByRole("button", { name: "Diminuir zoom" }),
  ).toBeDisabled();
  const viewport = dialog.getByRole("region", { name: "Foto ampliada" });
  await viewport.focus();
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await page.keyboard.press("ArrowDown");
  const keyboard = await transform(page);
  expect(keyboard.scale).toBeCloseTo(1.96);
  expect(keyboard.y).toBeLessThan(0);

  const box = await viewport.boundingBox();
  if (!box) throw new Error("Área de ampliação ausente.");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 65, {
    steps: 3,
  });
  await page.mouse.up();
  const dragged = await transform(page);
  expect(dragged.y).toBeLessThan(keyboard.y);

  await dialog.getByRole("button", { name: "Original", exact: true }).click();
  await expect(
    dialog.getByRole("img", { name: /Prévia da foto original/ }),
  ).toBeVisible();
  expect(await transform(page)).toEqual(dragged);
  await dialog.getByRole("button", { name: "Editada", exact: true }).click();
  await expect(
    dialog.getByRole("img", { name: /Prévia Vintage Classic/ }),
  ).toBeVisible();
  expect(await transform(page)).toEqual(dragged);

  await dialog.getByRole("button", { name: "Enquadrar" }).click();
  expect(await transform(page)).toEqual({ x: 0, y: 0, scale: 1 });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(launcher).toBeFocused();
  await expect(
    page.locator("#photo-preview canvas[role='img']:visible"),
  ).toHaveCount(1);
});

test.describe("visualizador por toque", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });

  test("começa a pinça na foto do editor mesmo após pressionar com um dedo", async ({
    page,
    context,
  }) => {
    await page.goto("./");
    await page.locator("#photo-file").setInputFiles(portrait);
    const edited = page.getByRole("img", { name: /Prévia Vintage Classic/ });
    const original = page.getByRole("img", { name: /Prévia da foto original/ });
    await expect(edited).toBeVisible();
    const box = await edited.boundingBox();
    if (!box) throw new Error("Prévia ausente.");
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);

    await page.touchscreen.tap(x, y);
    await expect(edited).toBeVisible();

    const cdp = await context.newCDPSession(page);
    const first = { x, y: y - 30, id: 1 };
    const second = { x, y: y + 30, id: 2 };
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [first],
    });
    await expect(original).toBeVisible();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [first, second],
    });
    const dialog = page.getByRole("dialog", { name: "Visualizar foto" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Editada" }),
    ).toHaveAttribute("aria-pressed", "true");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { ...first, y: y - 90 },
        { ...second, y: y + 90 },
      ],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect
      .poll(async () => (await transform(page)).scale)
      .toBeGreaterThan(2);
    await dialog.getByRole("button", { name: "Fechar visualizador" }).click();
    await expect(edited).toBeVisible();
  });

  test("aproveita o retrato, aceita duplo toque e pinça e enquadra em paisagem", async ({
    page,
    context,
  }) => {
    await page.goto("./");
    await page.locator("#photo-file").setInputFiles(portrait);
    const main = page.getByRole("img", { name: /Prévia Vintage Classic/ });
    await expect(main).toBeVisible();
    const fit = await main.boundingBox();
    const save = await page
      .getByRole("button", { name: "Salvar foto" })
      .boundingBox();
    if (!fit || !save) throw new Error("Editor indisponível.");
    expect(fit.height).toBeGreaterThan(844 * 0.45);
    expect(fit.width / fit.height).toBeCloseTo(48 / 72, 2);
    expect(fit.y + fit.height).toBeLessThan(save.y);

    const dialog = await openViewer(page);
    const viewport = dialog.getByRole("region", { name: "Foto ampliada" });
    const box = await viewport.boundingBox();
    if (!box) throw new Error("Área de ampliação ausente.");
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await expect(page.locator("#viewer-zoom-value")).toHaveText("200%");
    await dialog.getByRole("button", { name: "Enquadrar" }).click();

    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: x - 32, y, id: 1 },
        { x: x + 32, y, id: 2 },
      ],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: x - 92, y, id: 1 },
        { x: x + 92, y, id: 2 },
      ],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect
      .poll(async () => (await transform(page)).scale)
      .toBeGreaterThan(2);
    const zoom = (await transform(page)).scale;

    await page.setViewportSize({ width: 844, height: 390 });
    const frame = dialog.getByRole("img", { name: /Prévia Vintage Classic/ });
    await expect(frame).toBeVisible();
    expect((await transform(page)).scale).toBeCloseTo(zoom);
    await dialog.getByRole("button", { name: "Enquadrar" }).click();
    await expect(frame).toBeInViewport({ ratio: 0.99 });
    await expect(
      dialog.getByRole("button", { name: "Fechar visualizador" }),
    ).toBeInViewport();
    await dialog.getByRole("button", { name: "Fechar visualizador" }).click();
    await expect(dialog).toBeHidden();
  });
});

test("carrega uma prévia maior apenas quando o zoom precisa, funciona offline e libera os canvases", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    const decode = window.createImageBitmap.bind(window);
    const state = { decodes: 0 };
    Object.defineProperty(window, "viewerTest", { value: state });
    window.createImageBitmap = ((
      ...args: Parameters<typeof createImageBitmap>
    ) => {
      state.decodes++;
      return Reflect.apply(decode, window, args);
    }) as typeof createImageBitmap;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.locator("#offline-ready")).toBeVisible();
  const source = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 2200;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível.");
    const gradient = ctx.createLinearGradient(0, 0, 1600, 2200);
    gradient.addColorStop(0, "#579eb5");
    gradient.addColorStop(1, "#be795e");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1600, 2200);
    return canvas.toDataURL("image/png").split(",")[1] ?? "";
  });
  await context.setOffline(true);
  try {
    await page.reload();
    await page.locator("#photo-file").setInputFiles({
      name: "retrato-sintetico.png",
      mimeType: "image/png",
      buffer: Buffer.from(source, "base64"),
    });
    const dialog = await openViewer(page);
    const decodes = () =>
      page.evaluate(() => Reflect.get(window, "viewerTest").decodes as number);
    expect(await decodes()).toBe(1);
    const increase = dialog.getByRole("button", { name: "Aumentar zoom" });
    for (let i = 0; i < 4; i++) await increase.click();
    const detail = dialog.getByRole("img", { name: "Foto editada ampliada" });
    await expect(detail).toBeVisible({ timeout: 20000 });
    const pixels = await detail.evaluate((canvas: HTMLCanvasElement) => ({
      width: canvas.width,
      height: canvas.height,
    }));
    expect(pixels.height).toBeGreaterThan(1280);
    expect(pixels.height).toBeLessThanOrEqual(2048);
    expect(pixels.width * pixels.height).toBeLessThanOrEqual(2_000_000);
    expect(pixels.width / pixels.height).toBeCloseTo(1600 / 2200, 2);
    expect(await decodes()).toBe(2);
    const canvas = await detail.elementHandle();
    await dialog.getByRole("button", { name: "Original", exact: true }).click();
    await expect(
      dialog.getByRole("img", { name: "Foto original ampliada" }),
    ).toBeVisible();
    expect(await decodes()).toBe(2);
    await page.keyboard.press("Escape");
    expect(
      await canvas?.evaluate((element: HTMLCanvasElement) => element.width),
    ).toBe(0);
    await expect(
      page.getByRole("img", { name: /Prévia Vintage Classic/ }),
    ).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});

test("zoom e comparação preservam os bytes do PNG exportado", async ({
  page,
}) => {
  await page.goto("./");
  await page.locator("#photo-file").setInputFiles(portrait);
  await page
    .getByRole("combobox", { name: "Formato" })
    .selectOption("image/png");
  const save = async () => {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    return {
      name: download.suggestedFilename(),
      bytes: await readFile(await download.path()),
    };
  };
  const original = await save();
  const dialog = await openViewer(page);
  await dialog.getByRole("button", { name: "Aumentar zoom" }).click();
  await dialog.getByRole("button", { name: "Original", exact: true }).click();
  await dialog.getByRole("button", { name: "Fechar visualizador" }).click();
  const final = await save();
  expect(final.name).toBe("portrait-alpha-vintage-classic-100.png");
  expect(final).toEqual(original);
});
