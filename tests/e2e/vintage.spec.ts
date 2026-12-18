import { fileURLToPath } from "node:url";
import { expect, type Locator, test } from "@playwright/test";

const photo = fileURLToPath(
  new URL("../fixtures/portrait-alpha.png", import.meta.url),
);
const otherPhoto = fileURLToPath(
  new URL("../fixtures/square.webp", import.meta.url),
);

function pixels(preview: Locator) {
  return preview.evaluate((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Prévia indisponível.");
    }
    return Array.from(
      context.getImageData(0, 0, canvas.width, canvas.height).data,
    );
  });
}

test("aplica o Vintage Classic, alterna a foto original e restaura o padrão", async ({
  page,
}) => {
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles(photo);
  const originalButton = page.getByRole("button", {
    name: "Original",
    exact: true,
  });
  const vintageButton = page.getByRole("button", {
    name: "Editada",
    exact: true,
  });
  const original = page.getByRole("img", { name: /Prévia da foto original/ });
  const vintage = page.getByRole("img", {
    name: "Prévia Vintage Classic, intensidade 100%",
  });
  const slider = page.getByRole("slider", { name: "Intensidade" });

  await expect(vintage).toBeVisible();
  const baseline = await pixels(vintage);
  await originalButton.click();
  await expect(originalButton).toHaveAttribute("aria-pressed", "true");
  await expect(original).toBeVisible();
  const initial = await pixels(original);
  expect(baseline).not.toEqual(initial);
  expect(baseline.filter((_, index) => index % 4 === 3)).toEqual(
    initial.filter((_, index) => index % 4 === 3),
  );
  await vintageButton.click();
  await expect(vintage).toBeVisible();
  expect(await pixels(vintage)).toEqual(baseline);

  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "0%");
  await expect(original).toBeVisible();
  expect(await pixels(original)).toEqual(initial);

  await slider.fill("65");
  const full = page.getByRole("img", {
    name: "Prévia Vintage Classic, intensidade 65%",
  });
  await expect(full).toBeVisible();
  expect(await pixels(full)).not.toEqual(baseline);

  await page.getByRole("button", { name: "Restaurar padrão" }).click();
  await expect(vintage).toBeVisible();
  expect(await pixels(vintage)).toEqual(baseline);
});

test("descarta intensidade obsoleta e encerra a sessão ao trocar ou remover a foto", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    const terminate = Worker.prototype.terminate;
    const previewWorkers = new WeakSet<Worker>();
    let rendered = 0;
    let closed = 0;
    Worker.prototype.postMessage = function (
      data: { kind?: string },
      options?: Transferable[] | StructuredSerializeOptions,
    ) {
      if (data.kind === "render") {
        previewWorkers.add(this);
        rendered++;
        document.documentElement.dataset.effectRequests = String(rendered);
        if (rendered === 1 || rendered === 3) {
          window.addEventListener(
            "release-vintage-test",
            () => Reflect.apply(send, this, [data, options]),
            { once: true },
          );
          return;
        }
      }
      Reflect.apply(send, this, [data, options]);
    };
    Worker.prototype.terminate = function () {
      if (previewWorkers.has(this))
        document.documentElement.dataset.closedWorkers = String(++closed);
      terminate.call(this);
    };
  });
  await page.goto("./");
  const input = page.locator("input[type=file]");
  await input.setInputFiles(photo);
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-effect-requests", "1");
  const slider = page.getByRole("slider");
  await slider.evaluate((element: HTMLInputElement) => {
    for (const amount of [21, 45, 71]) {
      element.value = String(amount);
      element.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await expect(root).toHaveAttribute("data-effect-requests", "1");
  await page.evaluate(() =>
    window.dispatchEvent(new Event("release-vintage-test")),
  );
  await expect(
    page.getByRole("img", { name: "Prévia Vintage Classic, intensidade 71%" }),
  ).toBeVisible();
  await expect(root).toHaveAttribute("data-effect-requests", "2");

  await slider.fill("93");
  await expect(root).toHaveAttribute("data-effect-requests", "3");
  await input.setInputFiles(otherPhoto);
  await expect(root).toHaveAttribute("data-closed-workers", "1");
  const replacement = page.getByRole("img", {
    name: "Prévia Vintage Classic, intensidade 100%",
  });
  await expect(replacement).toHaveAttribute("width", "64");
  await expect(replacement).toHaveAttribute("height", "64");
  await page.evaluate(() =>
    window.dispatchEvent(new Event("release-vintage-test")),
  );
  await expect(replacement).toBeVisible();

  await page.getByRole("button", { name: "Voltar à tela inicial" }).click();
  await expect(root).toHaveAttribute("data-closed-workers", "2");
  await expect(page.getByRole("slider")).toHaveCount(0);
  await expect(page.getByRole("img")).toHaveCount(0);
});

test("usa o caminho cooperativo sem Worker", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "Worker", { value: undefined }),
  );
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles(otherPhoto);
  await expect(
    page.getByRole("img", { name: "Prévia Vintage Classic, intensidade 100%" }),
  ).toBeVisible();
});
