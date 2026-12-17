import { readdir, readFile } from "node:fs/promises";
import { cpus, totalmem } from "node:os";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { amberLook } from "../../scripts/author-hybrid-luts.mjs";
import { compileLut, readLut } from "../../src/engine/lut3d.ts";

const root = new URL(
  "../../public/hybrid/vintage-hybrid-fixture-v1/",
  import.meta.url,
);
const rows = [];
const representative = [
  [38, 38, 38],
  [170, 170, 170],
  [235, 235, 235],
  [192, 137, 109],
  [176, 105, 132],
  [104, 169, 166],
];
const count = 400_000;
const samples = new Uint8Array(count * 3);
let random = 117;
for (let i = 0; i < samples.length; i++) {
  random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
  samples[i] = random >>> 24;
}

for (const size of [17, 33]) {
  const packet = await readFile(new URL(`lut/amber-${size}.rgb16le`, root));
  const lut = readLut(Uint8Array.from(packet).buffer, size);
  for (const method of ["trilinear", "tetrahedral"]) {
    const transform = compileLut(lut, method);
    const pixel = [0, 0, 0];
    function renderAll() {
      for (let offset = 0; offset < samples.length; offset += 3) {
        pixel[0] = samples[offset];
        pixel[1] = samples[offset + 1];
        pixel[2] = samples[offset + 2];
        transform(pixel, 0, 0);
      }
    }
    renderAll();
    const timings = [];
    for (let trial = 0; trial < 7; trial++) {
      const start = performance.now();
      renderAll();
      timings.push(performance.now() - start);
    }
    let absolute = 0;
    let maxError = 0;
    // Fixed RGB grid plus separately inspectable representative swatches.
    for (let r = 0; r <= 255; r += 5) {
      for (let g = 0; g <= 255; g += 5) {
        for (let b = 0; b <= 255; b += 5) {
          const expected = amberLook(r / 255, g / 255, b / 255);
          const rgb = [r, g, b];
          transform(rgb, 0, 0);
          for (let channel = 0; channel < 3; channel++) {
            const error = Math.abs(rgb[channel] - 255 * expected[channel]);
            maxError = Math.max(maxError, error);
            absolute += error;
          }
        }
      }
    }
    rows.push({
      size,
      method,
      bytes: packet.byteLength,
      medianMs: timings.sort((a, b) => a - b)[3].toFixed(2),
      maeRgb: (absolute / (52 ** 3 * 3)).toFixed(3),
      maxRgb: maxError.toFixed(3),
      swatches: representative
        .map((rgb) => {
          const result = [...rgb];
          transform(result, 0, 0);
          return result.map(Math.round).join("/");
        })
        .join(" · "),
    });
  }
}
console.log({
  node: process.version,
  cpu: cpus()[0]?.model,
  memoryGiB: Math.round(totalmem() / 2 ** 30),
  pixels: count,
});
console.table(rows);
let packaged = 0;
for (const file of await readdir(root, {
  recursive: true,
  withFileTypes: true,
})) {
  if (file.isFile())
    packaged += (await readFile(`${file.parentPath}/${file.name}`)).byteLength;
}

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
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}`);
    const result = await page.evaluate(async () => {
      const { createHybridCache } = await import(
        "/src/resources/hybrid/cache.ts"
      );
      const { authoredHybridOptions, hybridOptions } = await import(
        "/src/engine/hybrid-options.ts"
      );
      const cache = createHybridCache();
      await cache.load(hybridOptions[3]);
      const full = cache.totals();
      await cache.load(hybridOptions[2]);
      const reused = cache.totals();
      await cache.load(authoredHybridOptions[3]);
      const authored = cache.totals();
      await cache.load(hybridOptions[3]);
      const switchedBack = cache.totals();
      cache.clear();
      return { full, reused, authored, switchedBack, released: cache.totals() };
    });
    console.log({ browser: browser.version(), packaged, ...result });
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
