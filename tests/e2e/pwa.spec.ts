import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const fixture = fileURLToPath(
  new URL("../fixtures/portrait-alpha.png", import.meta.url),
);

test("manifesto estável, ícones opacos e zona segura maskable", async ({
  page,
}) => {
  await page.goto("./");
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>(
      'link[rel="manifest"]',
    );
    if (!link) throw new Error("Manifesto ausente.");
    const response = await fetch(link.href);
    return { url: link.href, data: await response.json() };
  });
  expect(manifest.data).toMatchObject({
    id: new URL(page.url()).pathname,
    name: "Vintage Memories",
    short_name: "Vintage",
    lang: "pt-BR",
    start_url: "./",
    scope: "./",
    display: "standalone",
    orientation: "any",
    theme_color: "#191816",
    background_color: "#191816",
  });
  expect(manifest.data.icons).toHaveLength(4);
  const icons = await page.evaluate(async ({ url, data }) => {
    const assets = [
      ...data.icons,
      {
        src: document.querySelector<HTMLLinkElement>(
          'link[rel="apple-touch-icon"]',
        )?.href,
        sizes: "180x180",
      },
    ];
    return Promise.all(
      assets.map(async (item) => {
        const response = await fetch(new URL(item.src, url));
        const bitmap = await createImageBitmap(await response.blob());
        const { width, height } = bitmap;
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas indisponível.");
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const pixels = ctx.getImageData(0, 0, width, height).data;
        let opaque = true;
        let radius = 0;
        for (let i = 0; i < width * height; i++) {
          opaque &&= pixels[i * 4 + 3] === 255;
          if ((pixels[i * 4] ?? 0) > 90) {
            radius = Math.max(
              radius,
              Math.hypot(
                (i % width) - width / 2,
                Math.floor(i / width) - height / 2,
              ) / width,
            );
          }
        }
        return {
          width,
          height,
          sizes: item.sizes,
          opaque,
          safe: item.purpose !== "maskable" || (radius > 0.2 && radius < 0.4),
        };
      }),
    );
  }, manifest);
  for (const icon of icons) {
    expect(`${icon.width}x${icon.height}`).toBe(icon.sizes);
    expect(icon.opaque).toBe(true);
    expect(icon.safe).toBe(true);
  }
});

test("invoca instalação apenas pelo clique e oculta controles em modo standalone", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, {
      prompt: async () => {
        document.documentElement.dataset.prompted = "true";
      },
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });
    window.dispatchEvent(event);
  });
  const button = page.getByRole("button", { name: "Instalar aplicativo" });
  await expect(button).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-prompted",
    "true",
  );
  await button.click();
  await expect(page.locator("html")).toHaveAttribute("data-prompted", "true");
  await expect(button).toBeHidden();
  await context.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await page.reload();
  await expect(page.locator("#install-help")).toBeHidden();
  await expect(button).toBeHidden();
});

test("os seis filtros exportam offline e só arquivos do build entram no cache", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await expect(page.locator("#offline-ready")).toBeVisible();
  await context.setOffline(true);
  try {
    await page.reload();
    await page.locator("#photo-file").setInputFiles(fixture);
    for (const [id, label] of [
      ["vintage-classic", "Vintage Classic"],
      ["kodak-1970", "Kodak 1970"],
      ["polaroid", "Polaroid"],
      ["retro-1990", "Retro 1990"],
      ["classic-black-and-white", "Classic Black & White"],
      ["cinematic-vintage", "Cinematic Vintage"],
    ]) {
      await page.getByRole("radio", { name: label }).check();
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Salvar foto" }).click(),
      ]);
      expect(file.suggestedFilename()).toBe(`portrait-alpha-${id}-100.jpg`);
      expect(await file.failure()).toBeNull();
    }
    const urls = await page.evaluate(async () => {
      const keys = await caches.keys();
      return (
        await Promise.all(
          keys.map(async (key) =>
            (await (await caches.open(key)).keys()).map(({ url }) => url),
          ),
        )
      ).flat();
    });
    expect(urls.some((url) => url.includes("reference-33"))).toBe(true);
    expect(
      urls.some((url) => /fixture-v1|portrait-alpha|^blob:/.test(url)),
    ).toBe(false);
  } finally {
    await context.setOffline(false);
  }
});

test("compartilha o arquivo exportado após ação explícita e mantém o download", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: (data: ShareData) => Boolean(data.files?.length) },
      share: {
        value: async (data: ShareData) => {
          const file = data.files?.[0];
          document.documentElement.dataset.shared = `${file?.name} ${file?.type}`;
        },
      },
    });
  });
  await page.goto("./");
  await page.locator("#photo-file").setInputFiles(fixture);
  await page
    .getByRole("combobox", { name: "Formato" })
    .selectOption("image/png");
  const downloads: string[] = [];
  page.on("download", (file) => downloads.push(file.suggestedFilename()));
  await page.getByRole("button", { name: "Preparar compartilhamento" }).click();
  const link = page.getByRole("link", { name: "Baixar arquivo" });
  await expect(link).toBeVisible();
  expect(downloads).toEqual([]);
  await expect(page.locator("html")).not.toHaveAttribute("data-shared", /.+/);
  await page.getByRole("button", { name: "Compartilhar foto" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-shared",
    "portrait-alpha-vintage-classic-100.png image/png",
  );
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    link.click(),
  ]);
  expect(file.suggestedFilename()).toBe(
    "portrait-alpha-vintage-classic-100.png",
  );
  expect(await file.failure()).toBeNull();
  await page
    .getByRole("combobox", { name: "Formato" })
    .selectOption("image/jpeg");
  await expect(
    page.getByRole("button", { name: "Compartilhar foto" }),
  ).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Preparar compartilhamento" }),
  ).toBeEnabled();
});

test("repara um recurso essencial removido do cache após reconectar", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator("#offline-ready")).toBeVisible();
  await page.evaluate(async () => {
    const [key] = await caches.keys();
    if (!key) throw new Error("Cache ausente.");
    const cache = await caches.open(key);
    const mark = (await cache.keys()).find(({ url }) =>
      url.endsWith("/mark.svg"),
    );
    if (!mark) throw new Error("Recurso ausente.");
    await cache.delete(mark);
    window.dispatchEvent(new Event("pageshow"));
  });
  await expect(page.locator("#offline-ready")).toBeHidden();
  await page.getByRole("button", { name: "Preparar uso offline" }).click();
  await expect(page.locator("#offline-ready")).toBeVisible();
});

test("recupera a primeira instalação incompleta e espera fechar as janelas para atualizar", async ({
  baseURL,
  context,
}) => {
  const scope = new URL(baseURL ?? "http://localhost/").pathname;
  const sw = await readFile("dist/sw.js", "utf8");
  let version = "initial";
  let broken = true;
  let blocked = 0;
  const types: Record<string, string> = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webmanifest": "application/manifest+json",
  };
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (!url.pathname.startsWith(scope)) {
        response.writeHead(404).end();
        return;
      }
      const file = url.pathname.slice(scope.length) || "index.html";
      response.setHeader("Cache-Control", "no-store");
      response.setHeader(
        "Content-Type",
        types[extname(file)] ?? "application/octet-stream",
      );
      if (broken && file === "icons/icon-192.png") {
        blocked++;
        response.writeHead(503).end();
      } else if (file === "sw.js") {
        response.end(
          sw.replace(
            /const core = prefix \+ "[a-f0-9]+";/,
            `const core = prefix + "${version}";`,
          ),
        );
      } else {
        response.end(await readFile(join("dist", file)));
      }
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const endpoint = server.address();
  if (!endpoint || typeof endpoint === "string")
    throw new Error("Servidor indisponível.");
  const url = `http://127.0.0.1:${endpoint.port}${scope}`;
  try {
    const editor = await context.newPage();
    await editor.goto(url);
    await expect.poll(() => blocked).toBeGreaterThan(0);
    await expect
      .poll(() =>
        editor.evaluate(async () =>
          Boolean(await navigator.serviceWorker.getRegistration()),
        ),
      )
      .toBe(false);
    broken = false;
    await editor.getByRole("button", { name: "Preparar uso offline" }).click();
    await expect(editor.locator("#offline-ready")).toBeVisible();
    await editor.locator("#photo-file").setInputFiles(fixture);
    await expect(
      editor.getByRole("button", { name: "Salvar foto" }),
    ).toBeEnabled();
    const home = await context.newPage();
    await home.goto(url);
    const updateTo = async (state: ServiceWorkerState) =>
      home.evaluate(async (expected) => {
        const reg = await navigator.serviceWorker.ready;
        const changed = new Promise<string>((resolve) => {
          reg.addEventListener(
            "updatefound",
            () => {
              const worker = reg.installing;
              worker?.addEventListener("statechange", () => {
                if (["installed", "redundant"].includes(worker.state))
                  resolve(worker.state);
              });
            },
            { once: true },
          );
        });
        await reg.update();
        return (await changed) === expected;
      }, state);

    version = "incomplete";
    broken = true;
    expect(await updateTo("redundant")).toBe(true);
    await expect
      .poll(() => home.evaluate(() => caches.keys()))
      .toEqual([expect.stringMatching(/:initial$/)]);
    version = "complete";
    broken = false;
    expect(await updateTo("installed")).toBe(true);
    await expect(home.locator("#app-update")).toBeVisible();
    await expect(
      editor.getByRole("img", { name: /Prévia Vintage Classic/ }),
    ).toBeVisible();
    const [file] = await Promise.all([
      editor.waitForEvent("download"),
      editor.getByRole("button", { name: "Salvar foto" }).click(),
    ]);
    expect(await file.failure()).toBeNull();
    await home.close();
    await editor.close();
    const reopened = await context.newPage();
    await reopened.goto(url);
    await expect(reopened.locator("#offline-ready")).toBeVisible();
    await expect
      .poll(() => reopened.evaluate(() => caches.keys()))
      .toEqual([expect.stringMatching(/:complete$/)]);
    await reopened.close();
  } finally {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections();
    });
  }
});
