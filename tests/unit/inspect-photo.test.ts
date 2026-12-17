import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PhotoImportError } from "../../src/image/import-error.ts";
import { inspectPhoto } from "../../src/image/inspect-photo.ts";
import { imageLimits, mib } from "../../src/image/limits.ts";

function fixture(name: string) {
  return readFile(new URL(`../fixtures/${name}`, import.meta.url));
}

function errorCode(code: PhotoImportError["code"]) {
  return (error: unknown) =>
    error instanceof PhotoImportError && error.code === code;
}

test("reconhece JPEG progressivo, PNG e WebP VP8/VP8L por conteúdo", async () => {
  const inputs = [
    { name: "progressive.jpg", mime: "image/jpeg", width: 96, height: 64 },
    { name: "portrait-alpha.png", mime: "image/png", width: 48, height: 72 },
    { name: "square.webp", mime: "image/webp", width: 64, height: 64 },
    { name: "lossy.webp", mime: "image/webp", width: 64, height: 64 },
  ];

  for (const { name, mime, width, height } of inputs) {
    const blob = new Blob([await fixture(name)], {
      type: "application/octet-stream",
    });
    const photo = await inspectPhoto(blob);
    assert.equal(photo.mime, mime, name);
    assert.equal(photo.decodeBlob.type, mime, name);
    assert.deepEqual(
      [photo.width, photo.height, photo.orientation],
      [width, height, 1],
      name,
    );
  }
});

test("lê EXIF e prepara um blob de decodificação sem orientação residual", async () => {
  const inputs = [
    ...Array.from({ length: 8 }, (_, index) => ({
      name: `orientation-${index + 1}.jpg`,
      orientation: index + 1,
    })),
    { name: "oriented.png", orientation: 6 },
    { name: "oriented.webp", orientation: 7 },
  ];
  for (const { name, orientation } of inputs) {
    const photo = await inspectPhoto(new Blob([await fixture(name)]));
    assert.equal(photo.orientation, orientation, name);
    const neutral = await inspectPhoto(photo.decodeBlob);
    assert.deepEqual(
      [neutral.width, neutral.height, neutral.orientation],
      [96, 64, 1],
      name,
    );
  }
});

test("lê a orientação TIFF em little-endian", async () => {
  const jpeg = await fixture("progressive.jpg");
  const exif = Buffer.from(
    "45786966000049492a0008000000010012010300010000000800000000000000",
    "hex",
  );
  const marker = Uint8Array.of(0xff, 0xe1, 0, exif.length + 2);
  const photo = await inspectPhoto(
    new Blob([jpeg.subarray(0, 2), marker, exif, jpeg.subarray(2)]),
  );
  assert.equal(photo.orientation, 8);
});

test("rejeita vazio, conteúdo desconhecido e conteúdo que só declara um MIME compatível", async () => {
  await assert.rejects(inspectPhoto(new Blob()), errorCode("empty"));
  await assert.rejects(
    inspectPhoto(new Blob(["GIF89a"], { type: "image/gif" })),
    errorCode("unsupported"),
  );
  await assert.rejects(
    inspectPhoto(new Blob(["<svg/>"], { type: "image/png" })),
    errorCode("unsupported"),
  );
});

test("rejeita APNG e WebP animado antes da decodificação", async () => {
  for (const name of ["animated.png", "animated.webp"]) {
    await assert.rejects(
      inspectPhoto(new Blob([await fixture(name)])),
      errorCode("animated"),
      name,
    );
  }
});

test("detecta truncamento nos três formatos e CRC danificado em PNG", async () => {
  for (const name of [
    "orientation-1.jpg",
    "portrait-alpha.png",
    "square.webp",
  ]) {
    const source = await fixture(name);
    await assert.rejects(
      inspectPhoto(new Blob([source.subarray(0, -2)])),
      errorCode("invalid"),
      name,
    );
  }

  const corrupt = await fixture("portrait-alpha.png");
  const data = corrupt.indexOf("IDAT") + 4;
  corrupt[data] = (corrupt[data] ?? 0) ^ 1;
  await assert.rejects(inspectPhoto(new Blob([corrupt])), errorCode("invalid"));
});

test("verifica os limites em bytes e em pixels antes do decoder", async () => {
  const block = new Blob([new Uint8Array(mib)]);
  const aboveLimit = new Blob([
    ...Array.from({ length: imageLimits.maxFileBytes / mib }, () => block),
    Uint8Array.of(1),
  ]);
  await assert.rejects(inspectPhoto(aboveLimit), errorCode("size"));

  const header = (await fixture("portrait-alpha.png")).subarray(0, 33);
  header.writeUInt32BE(6001, 16);
  header.writeUInt32BE(4000, 20);
  await assert.rejects(
    inspectPhoto(new Blob([header])),
    errorCode("resolution"),
  );
});

test("rejeita dimensões inconsistentes entre o contêiner WebP e o quadro", async () => {
  const source = await fixture("oriented.webp");
  const width = source.indexOf("VP8X") + 12;
  source[width] = 100;
  await assert.rejects(inspectPhoto(new Blob([source])), errorCode("invalid"));
});

test("interrompe a leitura quando recebe uma seleção cancelada", async () => {
  const source = await fixture("portrait-alpha.png");
  await assert.rejects(
    inspectPhoto(new Blob([source]), AbortSignal.abort()),
    (error: unknown) =>
      error instanceof DOMException && error.name === "AbortError",
  );
});
