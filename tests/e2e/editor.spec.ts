import { expect, test } from "@playwright/test";

const png = {
  name: "amostra.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
    "base64",
  ),
};

test("carrega a tela em pt-BR e permite selecionar e remover pelo teclado", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("./");

  await expect(page).toHaveTitle("Vintage Memories");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Vintage Memories",
  );

  await page.keyboard.press("Tab");
  const choose = page.getByRole("button", { name: "Escolher foto" });
  await expect(choose).toBeFocused();

  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.keyboard.press("Enter"),
  ]);
  await chooser.setFiles(png);
  await expect(page.locator("#file-status")).toHaveText(
    "Foto selecionada: amostra.png",
  );

  await expect(
    page.getByRole("heading", { name: "Editar foto" }),
  ).toBeFocused();
  const back = page.getByRole("button", { name: "Voltar à tela inicial" });
  await back.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#file-status")).toBeEmpty();
  await expect(choose).toBeFocused();
  expect(pageErrors).toEqual([]);
});

test("informa um arquivo vazio e preserva o estado da seleção anterior", async ({
  page,
}) => {
  await page.goto("./");
  const input = page.locator("input[type=file]");
  await input.setInputFiles(png);
  await input.setInputFiles({
    ...png,
    name: "vazia.png",
    buffer: Buffer.alloc(0),
  });

  await expect(page.getByRole("alert")).toHaveText(
    "O arquivo está vazio. Escolha outra foto.",
  );
  await expect(page.locator("#file-status")).toContainText(png.name);

  await input.setInputFiles({ ...png, name: "outra.png" });
  await expect(page.locator("#file-status")).toContainText("outra.png");
  await expect(page.getByRole("alert")).toBeEmpty();
});

test("a seleção fica na sessão e a tela não solicita recursos externos", async ({
  page,
}) => {
  const requests: { url: string; method: string }[] = [];
  page.on("request", (request) => {
    requests.push({ url: request.url(), method: request.method() });
  });
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles(png);
  await expect(page.locator("#file-status")).toContainText(png.name);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    })),
  ).toEqual({ local: 0, session: 0 });

  await page.reload();
  await expect(page.locator("#file-status")).toBeEmpty();
  expect(requests.length).toBeGreaterThan(0);
  expect(
    requests.every(
      ({ url, method }) =>
        method === "GET" && new URL(url).origin === new URL(page.url()).origin,
    ),
  ).toBe(true);
});

test("mantém a ação visível e evita rolagem horizontal a 320 CSS px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("./");
  await expect(
    page.getByRole("button", { name: "Escolher foto" }),
  ).toBeInViewport();

  await page.locator("input[type=file]").setInputFiles({
    ...png,
    name: `${"amostra".repeat(20)}.png`,
  });
  await expect(
    page.getByRole("button", { name: "Trocar foto" }),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
