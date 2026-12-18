import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const fixtures = {
  vertical: fileURLToPath(
    new URL("../fixtures/portrait-alpha.png", import.meta.url),
  ),
  horizontal: fileURLToPath(
    new URL("../fixtures/progressive.jpg", import.meta.url),
  ),
  square: fileURLToPath(new URL("../fixtures/square.webp", import.meta.url)),
};

for (const [width, height, shape] of [
  [320, 640, "vertical"],
  [360, 800, "horizontal"],
  [390, 844, "square"],
  [412, 915, "vertical"],
  [740, 390, "horizontal"],
  [820, 1180, "square"],
  [1440, 900, "horizontal"],
] as const) {
  test(`editor responsivo a ${width} × ${height} com foto ${shape}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await expect(
      page.getByRole("button", { name: "Escolher foto" }),
    ).toBeInViewport();
    await page.locator("#photo-file").setInputFiles(fixtures[shape]);
    const canvas = page.getByRole("img", { name: /Prévia Vintage Classic/ });
    await expect(canvas).toBeVisible();
    const save = page.getByRole("button", { name: "Salvar foto" });
    const replace = page.getByRole("button", { name: "Trocar foto" });
    await expect(save).toBeInViewport();
    await expect(replace).toBeInViewport();
    const view = await canvas.evaluate((element: HTMLCanvasElement) => {
      const rect = element.getBoundingClientRect();
      return {
        ratio: rect.width / rect.height,
        original: element.width / element.height,
      };
    });
    expect(view.ratio).toBeCloseTo(view.original, 1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const saveRect = await save.boundingBox();
    const formatRect = await page
      .getByRole("combobox", { name: "Formato" })
      .boundingBox();
    expect(saveRect?.height).toBeGreaterThanOrEqual(44);
    expect((formatRect?.x ?? 0) + (formatRect?.width ?? 0)).toBeLessThan(
      saveRect?.x ?? 0,
    );
  });
}

test("compara ao segurar a foto e permite escolher filtros pelo teclado", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.locator("#photo-file").setInputFiles(fixtures.vertical);
  const edited = page.getByRole("img", { name: /Prévia Vintage Classic/ });
  await expect(edited).toBeVisible();
  const bounds = await edited.boundingBox();
  if (!bounds) throw new Error("Prévia ausente.");
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await page.mouse.down();
  await expect(
    page.getByRole("img", { name: /Prévia da foto original/ }),
  ).toBeVisible();
  await page.mouse.up();
  await expect(edited).toBeVisible();

  const classic = page.getByRole("radio", { name: "Vintage Classic" });
  await classic.focus();
  await expect(classic).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Kodak 1970" })).toBeChecked();
  await expect(
    page.getByRole("img", { name: /Prévia Kodak 1970/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar foto" })).toHaveCSS(
    "transition-property",
    "none",
  );

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Escolher foto" }),
  ).toBeVisible();
  await page.locator("#photo-file").setInputFiles(fixtures.vertical);
  await expect(page.getByRole("radio", { name: "Kodak 1970" })).toBeChecked();
  expect(await page.evaluate(() => Object.entries(localStorage))).toEqual([
    ["vintage-memories:filter", "kodak-1970"],
  ]);
});

test("só inicia as miniaturas após a prévia e abandona a fila ao trocar a foto", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    const terminate = Worker.prototype.terminate;
    let parked: Worker | undefined;
    Worker.prototype.postMessage = function (
      message: { kind?: string },
      options?: Transferable[] | StructuredSerializeOptions,
    ) {
      if (!parked && message.kind === "thumbnail") {
        parked = this;
        document.documentElement.dataset.thumbnailStarted = String(
          Boolean(
            document.querySelector(
              "#photo-preview canvas[aria-label^='Prévia Vintage Classic']:not([hidden])",
            ),
          ),
        );
        return;
      }
      Reflect.apply(send, this, [message, options]);
    };
    Worker.prototype.terminate = function () {
      if (parked === this)
        document.documentElement.dataset.thumbnailDiscarded = "true";
      terminate.call(this);
    };
  });
  await page.goto("./");
  const input = page.locator("#photo-file");
  await input.setInputFiles(fixtures.vertical);
  await expect(page.locator("html")).toHaveAttribute(
    "data-thumbnail-started",
    "true",
  );
  await input.setInputFiles(fixtures.square);
  await expect(page.locator("html")).toHaveAttribute(
    "data-thumbnail-discarded",
    "true",
  );
  const tiles = page.locator("#filter-gallery canvas[data-ready]");
  await expect(tiles).toHaveCount(6);
  expect(
    await tiles.evaluateAll((canvases: HTMLCanvasElement[]) =>
      canvases.every(({ width, height }) => width === 64 && height === 64),
    ),
  ).toBe(true);
});

test("só anuncia offline com o cache completo do build", async ({
  page,
  context,
}) => {
  await page.goto("./");
  const badge = page.locator("#offline-ready");
  await expect(badge).toBeVisible();
  await context.setOffline(true);
  try {
    await page.reload();
    await expect(badge).toBeVisible();
    const removed = await page.evaluate(async () => {
      const keys = await caches.keys();
      for (const name of keys) {
        const cache = await caches.open(name);
        const item = (await cache.keys()).find(({ url }) =>
          url.endsWith("/mark.svg"),
        );
        if (item) return cache.delete(item);
      }
      return false;
    });
    expect(removed).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await expect(badge).toBeHidden();
  } finally {
    await context.setOffline(false);
  }
});

test("tema mantém contraste para texto principal, controles e ação primária", async ({
  page,
}) => {
  await page.goto("./");
  const ratios = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const luminance = (hex: string) => {
      const channels = hex.trim().replace("#", "").match(/.{2}/g);
      const rgb = channels?.map(
        (channel) => Number.parseInt(channel, 16) / 255,
      );
      return (rgb ?? []).reduce((sum, value, index) => {
        const linear =
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        return sum + linear * ([0.2126, 0.7152, 0.0722][index] ?? 0);
      }, 0);
    };
    const against = (foreground: number, background: number) =>
      (Math.max(foreground, background) + 0.05) /
      (Math.min(foreground, background) + 0.05);
    const theme = (key: string) => luminance(root.getPropertyValue(key));
    const button = document.querySelector<HTMLButtonElement>("#choose-photo");
    if (!button) throw new Error("Ação principal indisponível.");
    const rgbHex = (rgb: string) =>
      (rgb.match(/\d+/g) ?? [])
        .slice(0, 3)
        .map((part) => Number(part).toString(16).padStart(2, "0"))
        .join("");
    const style = getComputedStyle(button);
    return [
      against(theme("--ink"), theme("--bg")),
      against(theme("--muted"), theme("--surface")),
      against(theme("--accent"), theme("--panel")),
      against(
        luminance(rgbHex(style.color)),
        luminance(rgbHex(style.backgroundColor)),
      ),
    ];
  });
  for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
});
