import assert from "node:assert/strict";
import test from "node:test";
import type { Preset, Rgb } from "../../src/engine/effects.ts";
import { blendIntensity, compilePreset } from "../../src/engine/pipeline.ts";
import { compileSplitTone } from "../../src/engine/split-tone.ts";
import { vintageClassicV1 as vintageClassic } from "../../src/engine/vintage-classic-v1.ts";
import { createVintageSession } from "../../src/engine/vintage-preview.ts";
import { vintageOptions } from "../../src/engine/vintage-variations.ts";

function variation(id: string): Preset {
  const preset = vintageOptions.find((item) => item.id === id);
  assert.ok(preset);
  return preset;
}

test("Classic Amber amplia a separação tonal e corrige o excesso de verde sem neutralizar a cor", () => {
  const tone = variation("classic-amber").effects.find(
    ({ kind }) => kind === "split-tone",
  );
  assert.ok(tone?.kind === "split-tone");
  const apply = compileSplitTone(tone);
  const shadow: Rgb = [35, 38, 40];
  const highlight: Rgb = [222, 222, 222];
  const neutral: Rgb = [160, 160, 160];
  const green: Rgb = [116, 151, 120];
  for (const pixel of [shadow, highlight, neutral, green])
    apply(pixel, 0.5, 0.5);
  assert.ok(shadow.every((channel) => channel > 0));
  assert.ok(highlight[0] < 255 && highlight[0] > highlight[2]);
  assert.ok(highlight[1] - shadow[1] > 185);
  assert.ok(neutral[0] - neutral[1] > 15);
  assert.ok(green[1] > green[0] && green[1] - green[0] < 25);
});

test("desgaste localizado deixa trechos de borda intactos e diferencia os cantos", () => {
  const preset = variation("antique-print");
  const wear = preset.effects.find(({ kind }) => kind === "print-wear");
  assert.ok(wear);
  const frame = { width: 520, height: 380 };
  const source = new Uint8ClampedArray(frame.width * frame.height * 4).fill(
    135,
  );
  const result = new Uint8ClampedArray(source.length);
  const isolated = { ...preset, effects: [wear] };
  compilePreset(isolated, 917, frame)(source, result);
  const central = (200 * frame.width + 220) * 4;
  assert.deepEqual(
    result.subarray(central, central + 4),
    source.subarray(central, central + 4),
  );
  const edge = Array.from({ length: 360 }, (_, x) => result[(x + 80) * 4]);
  const untouched = edge.filter((value) => value === 135).length;
  assert.ok(untouched > 30 && untouched < 330, String(untouched));
  const corners = [
    [0, 0],
    [500, 0],
    [0, 360],
    [500, 360],
  ].map(([x = 0, y = 0]) => {
    let sum = 0;
    for (let j = y; j < y + 20; j++) {
      for (let i = x; i < x + 20; i++) {
        sum += (result[(j * frame.width + i) * 4] ?? 135) - 135;
      }
    }
    return sum;
  });
  assert.ok(
    Math.max(...corners) > Math.min(...corners) * 1.5 + 50,
    corners.join(","),
  );
});

test("as quatro versões são distintas, preservam alfa e reproduzem o exportador por faixas", () => {
  const frame = { width: 155, height: 105 };
  const pixels = Uint8ClampedArray.from(
    { length: frame.width * frame.height * 4 },
    (_, i) => (i % 4 === 3 ? (i * 19) % 256 : (i * 41) % 256),
  );
  const seed = 576;
  const session = createVintageSession({
    pixels,
    frame,
    original: frame,
    seed,
  });
  assert.equal(vintageOptions[0], vintageClassic);
  const results = vintageOptions.map((preset) => {
    const full = new Uint8ClampedArray(pixels.length);
    const exported = new Uint8ClampedArray(pixels.length);
    const stride = frame.width * 4;
    const render = compilePreset(preset, seed, frame);
    for (let y = 0; y < frame.height; y += 13) {
      const start = y * stride;
      const end = (y + 13) * stride;
      render(pixels.subarray(start, end), full.subarray(start, end), y);
    }
    blendIntensity(pixels, full, exported, 64);
    const preview = session.render(64, preset);
    assert.deepEqual(preview, exported);
    assert.deepEqual(session.render(0, preset), pixels);
    for (let i = 3; i < pixels.length; i += 4)
      assert.equal(preview[i], pixels[i]);
    return preview;
  });
  for (const [index, first] of results.entries()) {
    for (const second of results.slice(index + 1))
      assert.notDeepEqual(first, second);
  }
  assert.deepEqual(session.render(64, vintageClassic), results[0]);
});

test("fibras físicas são determinísticas e afinam com a resolução da prévia", () => {
  const preset = variation("classic-amber");
  const fibers = preset.effects.find(({ kind }) => kind === "fibers");
  assert.ok(fibers?.kind === "fibers");
  const source = new Uint8ClampedArray(160 * 115 * 4).fill(188);
  const result = new Uint8ClampedArray(source.length);
  const render = compilePreset({ ...preset, effects: [fibers] }, 128, {
    width: 160,
    height: 115,
  });
  render(source, result);
  assert.notDeepEqual(result, source);
  assert.ok(
    result.every((value, i) => Math.abs(value - (source[i] ?? 0)) <= 5),
  );
});

test("a aparência média das variantes resiste à redução de resolução", () => {
  const low = { width: 96, height: 72 };
  const high = { width: 288, height: 216 };
  const source = (width: number, height: number) => {
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value =
          35 + (144 * (x + 0.5)) / width + (31 * (y + 0.5)) / height;
        pixels.set([value, value + 3, value + 7, 255], (y * width + x) * 4);
      }
    }
    return pixels;
  };

  for (const preset of vintageOptions.slice(1)) {
    const preview = source(low.width, low.height);
    const original = source(high.width, high.height);
    compilePreset(preset, 4954, low, high)(preview, preview);
    compilePreset(preset, 4954, high)(original, original);
    let difference = 0;
    for (let y = 0; y < low.height; y++) {
      for (let x = 0; x < low.width; x++) {
        for (let channel = 0; channel < 3; channel++) {
          let sum = 0;
          for (let dy = 0; dy < 3; dy++) {
            for (let dx = 0; dx < 3; dx++) {
              sum +=
                original[
                  ((y * 3 + dy) * high.width + x * 3 + dx) * 4 + channel
                ] ?? 0;
            }
          }
          difference += Math.abs(
            (preview[(y * low.width + x) * 4 + channel] ?? 0) - sum / 9,
          );
        }
      }
    }
    assert.ok(difference / (low.width * low.height * 3) < 2.5, preset.name);
  }
});
