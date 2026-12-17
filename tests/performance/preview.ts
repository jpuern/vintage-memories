import { cpus, platform, totalmem } from "node:os";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const sizes = [
  [2000, 1000],
  [4000, 2000],
  [4000, 3000],
  [6000, 4000],
] as const;

const server = await createServer({
  server: { host: "127.0.0.1", port: 5173, strictPort: true, watch: null },
});

try {
  await server.listen();
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });

  try {
    console.log({
      platform: platform(),
      cpu: cpus()[0]?.model,
      logicalCpus: cpus().length,
      memoryGiB: Math.round(totalmem() / 2 ** 30),
      browser: browser.version(),
      node: process.version,
    });

    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:5173");

    const rows = await page.evaluate(async (dimensions) => {
      const inspectorModule = "/src/image/inspect-photo.ts";
      const previewModule = "/src/image/preview.ts";
      const { inspectPhoto } = (await import(
        inspectorModule
      )) as typeof import("../../src/image/inspect-photo.ts");
      const {
        decodePreview,
        getPreviewDecodeSize,
        renderPreview,
        releasePreview,
      } = (await import(
        previewModule
      )) as typeof import("../../src/image/preview.ts");

      function median(samples: number[]) {
        const ordered = [...samples].sort((a, b) => a - b);
        return ordered[Math.floor(ordered.length / 2)]?.toFixed(1);
      }

      const fixtureModule = "/tests/performance/fixtures.ts";
      const { makeFixture } = (await import(
        fixtureModule
      )) as typeof import("./fixtures.ts");

      const results = [];
      for (const [width, height] of dimensions) {
        for (const mime of ["image/jpeg", "image/png"]) {
          const blob = await makeFixture(width, height, mime);
          const validationMs: number[] = [];
          const decodingMs: number[] = [];
          const renderMs: number[] = [];
          const totalMs: number[] = [];

          for (let run = 0; run <= 5; run++) {
            const file = new File([blob], "sintetica", { type: mime });
            const start = performance.now();
            const photo = await inspectPhoto(file);
            const size = getPreviewDecodeSize(photo);
            const inspected = performance.now();
            const decoded = await decodePreview(photo, size);
            const decodeFinished = performance.now();
            let rendered: number;
            try {
              const canvas = renderPreview(photo, decoded, size);
              try {
                // Force rasterization to complete before recording the elapsed time.
                canvas.getContext("2d")?.getImageData(0, 0, 1, 1);
                rendered = performance.now();
              } finally {
                releasePreview(canvas);
              }
            } finally {
              decoded.release();
            }

            if (run > 0) {
              validationMs.push(inspected - start);
              decodingMs.push(decodeFinished - inspected);
              renderMs.push(rendered - decodeFinished);
              totalMs.push(rendered - start);
            }
          }

          results.push({
            source: `${width}×${height}`,
            format: mime.replace("image/", ""),
            fileKiB: (blob.size / 1024).toFixed(0),
            validateMs: median(validationMs),
            decodeResizeMs: median(decodingMs),
            renderMs: median(renderMs),
            totalMedianMs: median(totalMs),
            totalMaxMs: Math.max(...totalMs).toFixed(1),
          });
        }
      }
      return results;
    }, sizes);

    console.table(rows);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
