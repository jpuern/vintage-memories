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
      memoryGiB: Math.round(totalmem() / 2 ** 30),
      browser: browser.version(),
      node: process.version,
    });
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:5173");

    const rows = await page.evaluate(async (dimensions) => {
      const modulePath = "/tests/performance/fixtures.ts";
      const { makeFixture } = (await import(
        modulePath
      )) as typeof import("./fixtures.ts");
      const input = document.querySelector<HTMLInputElement>("#photo-file");
      const slider =
        document.querySelector<HTMLInputElement>("#vintage-intensity");
      if (!input || !slider) {
        throw new Error("Editor indisponível.");
      }

      const workerTimes: number[] = [];
      let requests = 0;
      const send = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (
        data: { kind?: string },
        options?: Transferable[] | StructuredSerializeOptions,
      ) {
        if (data.kind === "render") {
          requests++;
          const start = performance.now();
          this.addEventListener(
            "message",
            () => workerTimes.push(performance.now() - start),
            { once: true },
          );
        }
        Reflect.apply(send, this, [data, options]);
      };

      const frame = () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const median = (samples: number[]) =>
        [...samples]
          .sort((a, b) => a - b)
          [Math.floor(samples.length / 2)]?.toFixed(1);
      const waitForPreview = async (intensity: number) => {
        const start = performance.now();
        const selector = `canvas[aria-label="Prévia Vintage Classic, intensidade ${intensity}%"]:not([hidden])`;
        while (!document.querySelector(selector)) {
          if (performance.now() - start > 15_000) {
            throw new Error(`Prévia de ${intensity}% indisponível.`);
          }
          await frame();
        }
      };
      const setIntensity = (amount: number) => {
        slider.value = String(amount);
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      };

      const results = [];
      for (const [width, height] of dimensions) {
        const blob = await makeFixture(width, height, "image/jpeg");
        const totalMs: number[] = [];
        const initialWorkerMs: number[] = [];
        const changeMs: number[] = [];
        const burstMs: number[] = [];
        const burstRequests: number[] = [];
        const maxFrameGaps: number[] = [];

        for (let run = 0; run <= 5; run++) {
          document.querySelector<HTMLButtonElement>("#remove-photo")?.click();
          const files = new DataTransfer();
          files.items.add(
            new File([blob], "sintetica.jpg", { type: blob.type }),
          );
          const start = performance.now();
          input.files = files.files;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          await waitForPreview(100);
          const total = performance.now() - start;
          const workerTime = workerTimes.at(-1);
          if (workerTime === undefined) {
            throw new Error("A medição requer o caminho Worker.");
          }

          const adjustment = performance.now();
          setIntensity(36);
          await waitForPreview(36);
          const latency = performance.now() - adjustment;

          const previousRequests = requests;
          let maxFrameGap = 0;
          let lastEvent = performance.now();
          for (let batch = 0; batch < 4; batch++) {
            for (let i = 0; i < 5; i++) {
              setIntensity(51 + batch * 5 + i);
            }
            lastEvent = performance.now();
            await frame();
            maxFrameGap = Math.max(maxFrameGap, performance.now() - lastEvent);
          }
          await waitForPreview(70);

          if (run > 0) {
            totalMs.push(total);
            initialWorkerMs.push(workerTime);
            changeMs.push(latency);
            burstMs.push(performance.now() - lastEvent);
            burstRequests.push(requests - previousRequests);
            maxFrameGaps.push(maxFrameGap);
          }
        }

        results.push({
          source: `${width}×${height}`,
          jpegKiB: (blob.size / 1024).toFixed(0),
          presetMs: median(initialWorkerMs),
          importToVintageMs: median(totalMs),
          totalMaxMs: Math.max(...totalMs).toFixed(1),
          changedMs: median(changeMs),
          burstLastMs: median(burstMs),
          burstRequests: `${Math.min(...burstRequests)}–${Math.max(...burstRequests)}`,
          maxFrameGapMs: Math.max(...maxFrameGaps).toFixed(1),
        });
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
