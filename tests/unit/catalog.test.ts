import assert from "node:assert/strict";
import test from "node:test";
import { vintageFinalCandidate } from "../../src/engine/calibration.ts";
import { filmBaselines, officialPresets } from "../../src/engine/catalog.ts";
import type { Preset, Rgb } from "../../src/engine/effects.ts";
import { compilePreset } from "../../src/engine/pipeline.ts";
import { compileSplitTone } from "../../src/engine/split-tone.ts";
import { printBounds } from "../../src/image/print-frame.ts";

test("o Vintage Classic oficial usa exatamente o processamento aprovado", () => {
  const [classic] = officialPresets;
  assert.equal(classic.id, "vintage-classic");
  assert.equal(classic.intensity.default, 100);
  assert.equal(classic.patternFamily, vintageFinalCandidate.patternFamily);
  assert.equal(classic.effects, vintageFinalCandidate.effects);
  assert.equal(classic.hybridPack, vintageFinalCandidate.hybridPack);
  assert.equal(new Set(officialPresets.map(({ id }) => id)).size, 6);
});

test("os filmes refinados mantêm os baselines e respondem de forma distinta a cor e luz", () => {
  const byId = (id: string, presets: readonly Preset[] = officialPresets) => {
    const found = presets.find((preset) => preset.id === id);
    assert.ok(found);
    return found;
  };
  const transform = (preset: Preset, input: Rgb) => {
    const film = preset.effects.find((effect) => effect.kind === "split-tone");
    assert.ok(film);
    const rgb: Rgb = [...input];
    compileSplitTone(film)(rgb, 0.5, 0.5);
    return rgb;
  };

  const kodak = byId("kodak-1970");
  const retro = byId("retro-1990");
  const cinema = byId("cinematic-vintage");
  for (const preset of [kodak, retro, cinema]) {
    const baseline = byId(`${preset.id}-v1`, filmBaselines);
    assert.equal(baseline.version, 1);
    assert.equal(preset.version, 2);
    assert.equal(baseline.patternFamily, preset.patternFamily);
    assert.notDeepEqual(
      transform(preset, [128, 128, 128]),
      transform(baseline, [128, 128, 128]),
    );
  }
  const kodakGreen = transform(kodak, [72, 164, 85]);
  const [red, green, blue] = kodakGreen;
  assert.ok(green > red && red > blue + 15);
  const kodakWhite = transform(kodak, [255, 255, 255]);
  assert.ok(kodakWhite[0] < 255 && kodakWhite[0] > kodakWhite[2] + 12);

  const saturated: Rgb = [54, 130, 221];
  const chroma = (rgb: Rgb) => Math.max(...rgb) - Math.min(...rgb);
  assert.ok(
    chroma(transform(retro, saturated)) <
      chroma(transform(byId("retro-1990-v1", filmBaselines), saturated)) * 0.8,
  );
  const [retroRed, retroGreen, retroBlue] = transform(retro, [38, 38, 38]);
  assert.ok(retroBlue > retroRed && retroRed > retroGreen);

  const [shadowR, shadowG, shadowB] = transform(cinema, [38, 38, 38]);
  assert.ok(shadowB > shadowG && shadowG > shadowR + 12);
  const [lightR, lightG, lightB] = transform(cinema, [228, 228, 228]);
  assert.ok(lightR > lightG && lightG > lightB + 12);
  assert.ok(transform(cinema, [255, 255, 255])[0] < 255);
  for (const skin of [
    [114, 71, 49],
    [214, 153, 122],
  ] as const) {
    const rendered = transform(cinema, [...skin]);
    assert.ok(rendered[0] > rendered[1] && rendered[1] > rendered[2]);
    assert.ok(
      rendered.every(
        (value, index) => Math.abs(value - (skin[index] ?? 0)) < 18,
      ),
    );
  }
});

test("os filmes têm assinaturas distintas, preservam alfa e não simulam papel envelhecido", () => {
  const frame = { width: 6, height: 2 };
  const input = Uint8ClampedArray.from([
    32, 32, 32, 255, 125, 125, 125, 255, 224, 224, 224, 255, 170, 80, 60, 180,
    75, 156, 125, 255, 80, 116, 180, 255, 220, 30, 50, 255, 90, 230, 75, 255,
    50, 65, 244, 255, 200, 150, 98, 140, 0, 0, 0, 255, 255, 0, 255, 0,
  ]);
  const signatures = new Set<string>();
  for (const preset of officialPresets.slice(1)) {
    assert.ok(
      preset.effects.every(
        ({ kind }) =>
          ![
            "surface-overlay",
            "scratches",
            "print-wear",
            "borders",
            "stains",
          ].includes(kind),
      ),
    );
    const render = compilePreset(preset, 87, frame);
    const a = new Uint8ClampedArray(input.length);
    const b = a.slice();
    render(input, a);
    render(input, b);
    assert.deepEqual(a, b);
    signatures.add(a.join(","));
    for (let i = 0; i < input.length; i += 4) {
      assert.equal(a[i + 3], input[i + 3]);
      if (preset.id === "classic-black-and-white" && input[i + 3] !== 0) {
        assert.equal(a[i], a[i + 1]);
        assert.equal(a[i], a[i + 2]);
      }
    }
  }
  assert.equal(signatures.size, 5);
});

test("a moldura Polaroid acomoda toda a composição com escala uniforme", () => {
  const frame = officialPresets.find(({ id }) => id === "polaroid")?.frame;
  assert.ok(frame);
  for (const original of [
    { width: 3000, height: 4000 },
    { width: 4000, height: 3000 },
    { width: 1500, height: 1500 },
    { width: 1, height: 20 },
  ]) {
    const rect = printBounds(original, frame, 100);
    assert.ok(
      Math.abs(rect.width / rect.height - original.width / original.height) <
        1e-9,
    );
    assert.ok(rect.left > 0 && rect.top > 0);
    assert.ok(original.height - rect.height - rect.top > rect.top);
    const mid = printBounds(original, frame, 30);
    assert.ok(mid.width > rect.width && mid.width < original.width);
    assert.deepEqual(printBounds(original, frame, 0), {
      left: 0,
      top: 0,
      ...original,
    });
  }
});
