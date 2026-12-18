import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const mark = new URL("../public/mark.svg", import.meta.url);
const output = new URL("../public/icons/", import.meta.url);
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
try {
  const page = await browser.newPage();
  const source = `data:image/svg+xml;base64,${(await readFile(mark)).toString("base64")}`;
  await mkdir(output, { recursive: true });
  for (const [name, size, scale] of [
    ["icon-192", 192, 0.83],
    ["icon-512", 512, 0.83],
    ["maskable-192", 192, 0.56],
    ["maskable-512", 512, 0.56],
    ["apple-touch", 180, 0.79],
    ["favicon-32", 32, 0.96],
  ]) {
    const data = await page.evaluate(
      async ({ source, size, scale }) => {
        const icon = new Image();
        icon.src = source;
        await icon.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const context = canvas.getContext("2d");
        const fill = context.createLinearGradient(0, 0, size, size);
        fill.addColorStop(0, "#292622");
        fill.addColorStop(1, "#191816");
        context.fillStyle = fill;
        context.fillRect(0, 0, size, size);
        const width = size * scale;
        const inset = (size - width) / 2;
        context.drawImage(icon, inset, inset, width, width);
        return canvas.toDataURL("image/png").split(",")[1];
      },
      { source, size, scale },
    );
    await writeFile(
      new URL(`${name}.png`, output),
      Buffer.from(data, "base64"),
    );
  }
} finally {
  await browser.close();
}
