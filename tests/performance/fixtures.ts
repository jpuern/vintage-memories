export async function makeFixture(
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
    canvas.width = 0;
    canvas.height = 0;
  }
}
