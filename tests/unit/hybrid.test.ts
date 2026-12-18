import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { compileBlend } from "../../src/engine/blend-modes.ts";
import type { Rgb } from "../../src/engine/effects.ts";
import { hybridOptions } from "../../src/engine/hybrid-options.ts";
import { compileSampler, mipmaps } from "../../src/engine/hybrid-sampling.ts";
import { compileLut, readLut } from "../../src/engine/lut3d.ts";
import { blendIntensity, compilePreset } from "../../src/engine/pipeline.ts";
import { inspectPhoto } from "../../src/image/inspect-photo.ts";
import {
  authoredHybridManifest,
  authoredHybridPack,
  compressedLimit,
  hybridManifest,
  hybridPack,
} from "../../src/resources/hybrid/manifest.ts";

const encoders = ["trilinear", "tetrahedral"] as const;

function cube(value: (x: number, y: number, z: number) => Rgb) {
  const bytes = new ArrayBuffer(48);
  const view = new DataView(bytes);
  let offset = 0;
  for (const z of [0, 1])
    for (const y of [0, 1])
      for (const x of [0, 1]) {
        for (const code of value(x, y, z)) {
          view.setUint16(offset, code * 65535, true);
          offset += 2;
        }
      }
  return readLut(bytes, 2);
}

test("valida LUT e preserva identidade, ordem dos eixos e extremos", () => {
  assert.throws(() => readLut(new ArrayBuffer(5), 33), RangeError);
  assert.throws(() => readLut(new ArrayBuffer(6), 1), RangeError);
  for (const method of encoders) {
    const transform = compileLut(
      cube((r, g, b) => [b, r, g]),
      method,
    );
    for (const pixel of [
      [0, 0, 0],
      [255, 255, 255],
      [41, 152, 236],
      [233, 181, 113],
      [139, 244, 65],
      [242, 18, 91],
      [177, 82, 205],
      [30, 180, 150],
    ] as Rgb[]) {
      const expected = [pixel[2], pixel[0], pixel[1]];
      transform(pixel, 0, 0);
      assert.deepEqual(pixel.map(Math.round), expected);
    }
  }
});

test("interpola um cubo não linear pelas duas geometrias", () => {
  const lut = cube((x, y, z) => [x * y * z, x, y]);
  const pixel: Rgb = [128, 128, 128];
  const tetra: Rgb = [...pixel];
  compileLut(lut, "trilinear")(pixel, 0, 0);
  compileLut(lut, "tetrahedral")(tetra, 0, 0);
  assert.ok(Math.abs(pixel[0] - 128 ** 3 / 255 ** 2) < 0.01);
  assert.ok(Math.abs(tetra[0] - 128) < 0.01);
});

test("modos W3C mantêm tons neutros e respeitam a cobertura da máscara", () => {
  for (const mode of ["soft-light", "overlay"] as const) {
    const src: Rgb = [32, 140, 222];
    compileBlend(mode)(src, 0.5, 0.5, 0.5, 1);
    assert.deepEqual(src, [32, 140, 222]);
  }
  const src: Rgb = [80, 80, 80];
  compileBlend("normal")(src, 1, 1, 1, 0);
  assert.deepEqual(src, [80, 80, 80]);
  compileBlend("normal")(src, 1, 1, 1, 0.25);
  assert.deepEqual(src, [123.75, 123.75, 123.75]);
  compileBlend("multiply")(src, 0, 0, 0, 1);
  assert.deepEqual(src, [0, 0, 0]);
  compileBlend("screen")(src, 1, 1, 1, 1);
  assert.deepEqual(src, [255, 255, 255]);
});

test("atlas não vaza entre células e cantos têm a mesma escala física em retrato e paisagem", () => {
  const atlas = {
    width: 4,
    height: 4,
    data: Uint8Array.from(
      { length: 16 },
      (_, i) => 50 * (Math.floor(i / 8) * 2 + (i % 4 >= 2 ? 1 : 0)),
    ),
  };
  const a = compileSampler(atlas, "corner", {
    seed: 0,
    spanX: 1,
    spanY: 0.5,
    samplingEdge: 1280,
  });
  const b = compileSampler(atlas, "corner", {
    seed: 0,
    spanX: 0.5,
    spanY: 1,
    samplingEdge: 1280,
  });
  assert.equal(a(0.97, 0.06), 50 / 255);
  assert.equal(b(0.94, 0.03), a(0.97, 0.06));
  assert.equal(a(0.5, 0.5), 0);
  assert.equal(a(0.03, 0.95), 100 / 255);
  assert.equal(
    mipmaps({ width: 2, height: 2, data: Uint8Array.of(0, 100, 200, 100) }).at(
      -1,
    )?.data[0],
    100,
  );
});

test("margem fina permanece contínua, determinística e junto à borda", () => {
  const empty = { width: 4, height: 8, data: new Uint8Array(32) };
  const context = { seed: 21, spanX: 1, spanY: 0.65, samplingEdge: 1280 };
  const shape = { marginWidth: 0.0038 };
  const sample = compileSampler(empty, "edge", context, false, 1.85, shape);
  const repeat = compileSampler(empty, "edge", context, false, 1.85, shape);
  const legacy = compileSampler(empty, "edge", context, false, 1.85);
  const outer = Array.from({ length: 46 }, (_, index) => {
    const x = (index + 1) / 48;
    const value = sample(x, 0.0005);
    assert.equal(value, repeat(x, 0.0005));
    assert.equal(legacy(x, 0.0005), 0);
    assert.equal(sample(x, 0.012), 0);
    return value;
  });
  assert.ok(Math.min(...outer) > 0.3);
  assert.ok(Math.max(...outer) - Math.min(...outer) > 0.15);
  const diagonal = 0.001;
  assert.ok(
    Math.abs(
      sample(diagonal * 0.65, diagonal - 0.000001) -
        sample(diagonal * 0.65, diagonal + 0.000001),
    ) < 0.002,
  );
});

test("hybrid compartilha coordenadas por faixas, preserva alfa e aplica intensidade zero exata", async () => {
  const preset = hybridOptions[0];
  const buffer = await readFile(
    new URL(
      "../../public/hybrid/vintage-hybrid-fixture-v1/lut/amber-33.rgb16le",
      import.meta.url,
    ),
  );
  const lut = readLut(Uint8Array.from(buffer).buffer, 33);
  const width = 7;
  const frame = { width, height: 9 };
  const pixels = Uint8ClampedArray.from(
    { length: width * frame.height * 4 },
    (_, index) => (index * 23) % 256,
  );
  const result = new Uint8ClampedArray(pixels.length);
  const bands = new Uint8ClampedArray(pixels.length);
  const render = compilePreset(preset, 77, frame, frame, { lut33: lut });
  render(pixels, result);
  for (let row = 0; row < frame.height; row++) {
    const start = row * width * 4;
    render(
      pixels.subarray(start, start + width * 4),
      bands.subarray(start, start + width * 4),
      row,
    );
  }
  assert.deepEqual(bands, result);
  for (let i = 3; i < pixels.length; i += 4) assert.equal(result[i], pixels[i]);
  assert.notDeepEqual(result, pixels);
  blendIntensity(pixels, result, bands, 0);
  assert.deepEqual(bands, pixels);
});

for (const [pack, manifest] of [
  [hybridPack, hybridManifest],
  [authoredHybridPack, authoredHybridManifest],
] as const) {
  test(`valida dimensões, canais e orçamento de ${pack}`, async () => {
    let bytes = 0;
    for (const item of Object.values(manifest)) {
      const assetPack = "size" in item ? hybridPack : pack;
      const root = new URL(
        `../../public/hybrid/${assetPack}/`,
        import.meta.url,
      );
      const asset = await readFile(new URL(item.file, root));
      bytes += asset.byteLength;
      if ("size" in item) {
        assert.equal(
          readLut(Uint8Array.from(asset).buffer, item.size).size,
          item.size,
        );
      } else {
        const info = await inspectPhoto(new Blob([asset]));
        assert.deepEqual(
          [info.width, info.height, info.orientation],
          [item.width, item.height, 1],
        );
        if (item.channel === "alpha") {
          assert.equal(info.mime, "image/png");
          assert.equal(asset[25], 6, "canal alfa explícito");
        } else {
          assert.equal(info.mime, "image/webp");
        }
      }
    }
    assert.ok(bytes <= compressedLimit);
  });
}
