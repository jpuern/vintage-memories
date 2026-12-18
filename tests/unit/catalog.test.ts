import assert from "node:assert/strict";
import test from "node:test";
import { vintageFinalCandidate } from "../../src/engine/calibration.ts";
import { officialPresets } from "../../src/engine/catalog.ts";
import { compilePreset } from "../../src/engine/pipeline.ts";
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
