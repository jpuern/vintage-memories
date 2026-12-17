import { expect, test } from "@playwright/test";

test("compara pacotes e intensidades em retrato, paisagem e quadrado", async ({
  page,
}) => {
  await page.goto("/");
  for (const [width, height] of [
    [360, 480],
    [480, 320],
    [360, 360],
  ] as const) {
    const png = await page.evaluate(
      async ({ width, height }) => {
        const canvas = new OffscreenCanvas(width, height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas indisponível");
        context.fillStyle = "#8daba2";
        context.fillRect(0, 0, width, height);
        context.clearRect(20, 20, 12, 20);
        return Array.from(
          new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer()),
        );
      },
      { width, height },
    );
    await page.locator("input[type=file]").setInputFiles({
      name: "sintetica.png",
      mimeType: "image/png",
      buffer: Buffer.from(png),
    });
    const picker = page.getByRole("combobox", {
      name: "Comparação experimental",
    });
    const slider = page.getByRole("slider");
    const read = async (name: string) => {
      const canvas = page.getByRole("img", { name });
      await expect(canvas).toBeVisible();
      return canvas.evaluate((element: HTMLCanvasElement) => {
        const { width, height } = element;
        const data = element
          .getContext("2d")
          ?.getImageData(0, 0, width, height).data;
        if (!data) throw new Error("Prévia indisponível");
        let rgbHash = 0;
        let alphaHash = 0;
        for (let index = 0; index < data.length; index += 4) {
          rgbHash =
            (Math.imul(rgbHash, 31) +
              (data[index] ?? 0) +
              (data[index + 1] ?? 0) * 257 +
              (data[index + 2] ?? 0) * 65537) |
            0;
          alphaHash = (Math.imul(alphaHash, 31) + (data[index + 3] ?? 0)) | 0;
        }
        return { width, height, rgbHash, alphaHash };
      });
    };
    await expect(picker).toBeEnabled();
    await picker.selectOption("hybrid-authored-full");
    await slider.fill("100");
    const authored = await read(
      "Prévia Hybrid autoral · composição completa, intensidade 100%",
    );
    await picker.selectOption("hybrid-full");
    const synthetic = await read(
      "Prévia Hybrid · composição completa, intensidade 100%",
    );
    expect(authored.rgbHash).not.toBe(synthetic.rgbHash);
    await picker.selectOption("hybrid-authored-full");
    expect(
      await read(
        "Prévia Hybrid autoral · composição completa, intensidade 100%",
      ),
    ).toEqual(authored);
    await slider.fill("85");
    const medium = await read(
      "Prévia Hybrid autoral · composição completa, intensidade 85%",
    );
    expect(medium.rgbHash).not.toBe(authored.rgbHash);
    await slider.fill("0");
    await expect(slider).toHaveAttribute("aria-valuetext", "0%");
    const zero = await read(
      `Prévia da foto original, ${width} por ${height} pixels`,
    );
    await page.getByRole("button", { name: "Original", exact: true }).click();
    const original = await read(
      `Prévia da foto original, ${width} por ${height} pixels`,
    );
    expect(zero).toEqual(original);
    expect(authored.alphaHash).toBe(original.alphaHash);
    expect([authored.width, authored.height]).toEqual([width, height]);
  }
});
