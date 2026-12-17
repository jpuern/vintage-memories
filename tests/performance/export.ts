import { cpus, platform, totalmem } from "node:os";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { startMemorySampler } from "./process-memory.ts";

const hybrid = process.env.BENCH_HYBRID;
if (hybrid && hybrid !== "synthetic" && hybrid !== "authored") {
  throw new Error("BENCH_HYBRID deve ser synthetic ou authored.");
}
const sizes = [
  [2000, 1000],
  [4000, 2000],
  [4000, 3000],
  [6000, 4000],
] as const;
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, watch: null },
});
try {
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string") {
    throw new Error("Porta de benchmark indisponível.");
  }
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
    await page.goto(`http://127.0.0.1:${address.port}`);
    const session = await browser.newBrowserCDPSession();
    const results = [];
    const median = (values: number[]) => {
      const sorted = [...values].sort((a, b) => a - b);
      return ((sorted[0] ?? 0) + (sorted[1] ?? 0)) / 2;
    };

    for (const size of hybrid ? sizes.slice(2) : sizes) {
      const source = await page.evaluateHandle(
        async ({ size: [width, height], hybrid }) => {
          const fixtureModule = "/tests/performance/fixtures.ts";
          const inspectModule = "/src/image/inspect-photo.ts";
          const seedModule = "/src/image/photo-seed.ts";
          const presetModule = "/src/engine/vintage-classic.ts";
          const hybridModule = "/src/engine/hybrid-options.ts";
          const { makeFixture } = (await import(
            fixtureModule
          )) as typeof import("./fixtures.ts");
          const { inspectPhoto } = (await import(
            inspectModule
          )) as typeof import("../../src/image/inspect-photo.ts");
          const { seedPhoto } = (await import(
            seedModule
          )) as typeof import("../../src/image/photo-seed.ts");
          const blob = await makeFixture(width, height, "image/jpeg");
          const photo = await inspectPhoto(blob);
          const seed = await seedPhoto(blob, new AbortController().signal);
          const { vintageClassic } = (await import(
            presetModule
          )) as typeof import("../../src/engine/vintage-classic.ts");
          if (!hybrid) return { photo, seed, preset: vintageClassic };
          const { hybridOptions, authoredHybridOptions } = (await import(
            hybridModule
          )) as typeof import("../../src/engine/hybrid-options.ts");
          const preset = (
            hybrid === "authored" ? authoredHybridOptions : hybridOptions
          ).find((option) => option.id.endsWith("-full"));
          if (!preset) throw new Error("Preset híbrido indisponível.");
          return { photo, seed, preset };
        },
        { size, hybrid },
      );

      try {
        const formats = hybrid
          ? (["image/jpeg"] as const)
          : (["image/jpeg", "image/png"] as const);
        for (const format of formats) {
          const samples = [];
          for (let trial = 0; trial < 2; trial++) {
            const { processInfo } = await session.send(
              "SystemInfo.getProcessInfo",
            );
            const stop = await startMemorySampler(
              processInfo.map(({ id }) => id),
            );
            let memory: number | undefined;
            let metrics: { processing: number; total: number; bytes: number };
            try {
              metrics = await page.evaluate(
                async ({ source, format }) => {
                  const modulePath = "/src/image/export-photo.ts";
                  const { exportPhoto } = (await import(
                    modulePath
                  )) as typeof import("../../src/image/export-photo.ts");
                  let processingStart = 0;
                  let encodingStart = 0;
                  const start = performance.now();
                  const result = await exportPhoto(
                    { ...source, format, intensity: 85 },
                    new AbortController().signal,
                    (stage) => {
                      if (stage === "processing") {
                        processingStart = performance.now();
                      } else {
                        encodingStart = performance.now();
                      }
                    },
                  );
                  return {
                    processing: encodingStart - processingStart,
                    total: performance.now() - start,
                    bytes: result.size,
                  };
                },
                { source, format },
              );
            } finally {
              memory = stop();
            }
            samples.push({ ...metrics, memory });
          }
          const peaks = samples.flatMap(({ memory }) =>
            memory === undefined ? [] : [memory],
          );
          results.push({
            source: size.join("×"),
            format,
            processingMs: median(
              samples.map(({ processing }) => processing),
            ).toFixed(0),
            totalMs: median(samples.map(({ total }) => total)).toFixed(0),
            outputKiB: ((samples[0]?.bytes ?? 0) / 1024).toFixed(0),
            peakRssDeltaMiB: peaks.length
              ? Math.max(...peaks).toFixed(1)
              : "indisponível",
          });
          console.log(results.at(-1));
        }
      } finally {
        await source.dispose();
      }
    }
    console.table(results);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
