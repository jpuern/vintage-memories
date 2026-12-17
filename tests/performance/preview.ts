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

      async function makeFixture(
        width: number,
        height: number,
        mime: string,
      ): Promise<Blob> {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Canvas indisponível para gerar a imagem sintética.");
        }
        const gradient = context.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, "#273e3b");
        gradient.addColorStop(0.55, "#6c838e");
        gradient.addColorStop(1, "#d6a57c");
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);

        for (let index = 0; index < 4000; index++) {
          const x = (index * 5291) % width;
          const y = (index * 8263) % height;
          context.fillStyle = `hsla(${(index * 97) % 360}, 60%, 70%, 0.18)`;
          context.fillRect(x, y, 10 + (index % 41), 10 + (index % 29));
        }

        try {
          return await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
              (blob) =>
                blob
                  ? resolve(blob)
                  : reject(new Error("Falha ao codificar a fixture.")),
              mime,
              0.9,
            ),
          );
        } finally {
          releasePreview(canvas);
        }
      }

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
