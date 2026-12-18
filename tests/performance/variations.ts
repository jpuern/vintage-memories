import { cpus, platform, totalmem } from "node:os";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, watch: null },
});
try {
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string")
    throw new Error("Servidor indisponível.");
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  try {
    console.log({
      platform: platform(),
      cpu: cpus()[0]?.model,
      memoryGiB: Math.round(totalmem() / 2 ** 30),
      browser: browser.version(),
      node: process.version,
    });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}/?dev=1`);
    const rows = await page.evaluate(async () => {
      const paths = {
        fixtures: "/tests/performance/fixtures.ts",
        choices: "/src/engine/vintage-variations.ts",
        inspect: "/src/image/inspect-photo.ts",
        seed: "/src/image/photo-seed.ts",
        export: "/src/image/export-photo.ts",
      };
      const { makeFixture } = (await import(
        paths.fixtures
      )) as typeof import("./fixtures.ts");
      const { vintageOptions } = (await import(
        paths.choices
      )) as typeof import("../../src/engine/vintage-variations.ts");
      const { inspectPhoto } = (await import(
        paths.inspect
      )) as typeof import("../../src/image/inspect-photo.ts");
      const { seedPhoto } = (await import(
        paths.seed
      )) as typeof import("../../src/image/photo-seed.ts");
      const { exportPhoto } = (await import(
        paths.export
      )) as typeof import("../../src/image/export-photo.ts");
      const input = document.querySelector<HTMLInputElement>("#photo-file");
      const variation =
        document.querySelector<HTMLSelectElement>("#vintage-variation");
      const slider =
        document.querySelector<HTMLInputElement>("#vintage-intensity");
      if (!input || !variation || !slider)
        throw new Error("Controles indisponíveis.");

      const file = new File(
        [await makeFixture(4000, 3000, "image/jpeg")],
        "fixture.jpg",
        { type: "image/jpeg" },
      );
      const { signal } = new AbortController();
      const photo = await inspectPhoto(file);
      const seed = await seedPhoto(file, signal);
      const mean = (values: number[]) =>
        (values.reduce((sum, item) => sum + item, 0) / values.length).toFixed(
          0,
        );
      const waitFor = async (name: string, intensity: number) => {
        const start = performance.now();
        const selector = `canvas[aria-label="Prévia ${name}, intensidade ${intensity}%"]:not([hidden])`;
        while (!document.querySelector(selector)) {
          if (performance.now() - start > 15_000)
            throw new Error(`Prévia indisponível para ${name}.`);
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => resolve()),
          );
        }
      };
      const results = [];
      for (const preset of vintageOptions) {
        const previews = [];
        const adjustments = [];
        const exports = [];
        const kernels = [];
        for (let run = 0; run < 2; run++) {
          document.querySelector<HTMLButtonElement>("#remove-photo")?.click();
          variation.value = preset.id;
          variation.dispatchEvent(new Event("change", { bubbles: true }));
          const transfer = new DataTransfer();
          transfer.items.add(file);
          input.files = transfer.files;
          let start = performance.now();
          input.dispatchEvent(new Event("change", { bubbles: true }));
          await waitFor(preset.name, 85);
          previews.push(performance.now() - start);
          start = performance.now();
          slider.value = "52";
          slider.dispatchEvent(new Event("input", { bubbles: true }));
          await waitFor(preset.name, 52);
          adjustments.push(performance.now() - start);

          let workStart = 0;
          let encodeStart = 0;
          start = performance.now();
          await exportPhoto(
            { photo, seed, preset, intensity: 85, format: "image/jpeg" },
            signal,
            (stage) => {
              if (stage === "processing") workStart = performance.now();
              else encodeStart = performance.now();
            },
          );
          exports.push(performance.now() - start);
          kernels.push(encodeStart - workStart);
        }
        results.push({
          preset: preset.name,
          previewMs: mean(previews),
          adjustmentMs: mean(adjustments),
          exportEffectMs: mean(kernels),
          exportTotalMs: mean(exports),
        });
      }
      return results;
    });
    console.table(rows);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
