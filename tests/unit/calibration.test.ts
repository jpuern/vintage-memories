import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  calibrationControlKeys,
  calibrationControls,
  calibrationLayerKeys,
  calibrationPreset,
  finalCalibration,
  hybridReferenceCandidate,
  initialCalibration,
  parseCalibration,
  serializeCalibration,
  vintageFinalCandidate,
} from "../../src/engine/calibration.ts";
import type { Rgb } from "../../src/engine/effects.ts";
import { compileLut, readLut } from "../../src/engine/lut3d.ts";
import { blendIntensity, compilePreset } from "../../src/engine/pipeline.ts";
import {
  authoredHybridPack,
  referenceLut,
} from "../../src/resources/hybrid/manifest.ts";

test("JSON canônico restaura valores e rejeita configurações inválidas", () => {
  const settings = initialCalibration();
  settings.values.amber = -75;
  settings.values.edgeScale = 340;
  settings.layers.grain = false;
  const text = serializeCalibration(settings, 73);
  assert.deepEqual(parseCalibration(text), {
    parameters: settings,
    intensity: 73,
  });
  const reordered = {
    layers: Object.fromEntries(Object.entries(settings.layers).reverse()),
    values: Object.fromEntries(Object.entries(settings.values).reverse()),
  } as typeof settings;
  assert.equal(serializeCalibration(reordered, 73), text);
  assert.equal(
    calibrationPreset(reordered).configurationKey,
    calibrationPreset(settings).configurationKey,
  );
  for (const invalid of [
    text.replace('"version": 1', '"version": 2'),
    text.replace('"amber": -75', '"amber": -121'),
    text.replace('"grain": false', '"grain": 0'),
    text.replace('"intensity": 73', '"intensity": 101'),
    text.replace('"amber": -75,', ""),
  ])
    assert.throws(() => parseCalibration(invalid));
  assert.deepEqual(
    initialCalibration(),
    parseCalibration(serializeCalibration(initialCalibration(), 100))
      .parameters,
  );
});

test("o perfil final preserva a gradação base e pode ser restaurado por JSON", () => {
  const settings = finalCalibration();
  const json = serializeCalibration(settings, 100);
  const restored = parseCalibration(json);
  assert.equal(restored.parameters.profile, "final");
  assert.equal(restored.intensity, 100);
  assert.deepEqual(
    calibrationPreset(restored.parameters).effects,
    vintageFinalCandidate.effects,
  );
  assert.equal(
    calibrationPreset(restored.parameters).exportTag,
    calibrationPreset(settings).exportTag,
  );
  assert.notEqual(
    calibrationPreset(settings).exportTag,
    calibrationPreset(initialCalibration()).exportTag,
  );
  assert.throws(() =>
    parseCalibration(json.replace('"profile": "final"', '"profile": "other"')),
  );
  assert.equal(vintageFinalCandidate.intensity.default, 100);
  for (const kind of ["lut3d", "grain", "vignette"] as const) {
    assert.deepEqual(
      vintageFinalCandidate.effects.find((effect) => effect.kind === kind),
      hybridReferenceCandidate.effects.find((effect) => effect.kind === kind),
    );
  }
  for (const resource of ["paper", "dust"] as const) {
    assert.deepEqual(
      vintageFinalCandidate.effects.find(
        (effect) =>
          effect.kind === "surface-overlay" && effect.resource === resource,
      ),
      hybridReferenceCandidate.effects.find(
        (effect) =>
          effect.kind === "surface-overlay" && effect.resource === resource,
      ),
    );
  }
});

test("controles de cada camada compõem o candidato e aceitam os extremos", () => {
  const settings = initialCalibration();
  assert.deepEqual(
    calibrationPreset(settings).effects,
    hybridReferenceCandidate.effects,
  );
  for (const control of calibrationControlKeys) {
    const { min, max, initial } = calibrationControls[control];
    settings.values[control] = min === initial ? max : min;
    const changed = calibrationPreset(settings);
    assert.notDeepEqual(
      changed.effects,
      hybridReferenceCandidate.effects,
      control,
    );
    settings.values[control] = initial;
  }
  for (const layer of calibrationLayerKeys) settings.layers[layer] = false;
  assert.deepEqual(calibrationPreset(settings).effects, []);
});

test("o cubo de referência separa tons neutros e conserva traços de rosa e verde-água", async () => {
  const bytes = await readFile(
    new URL(
      `../../public/hybrid/${authoredHybridPack}/${referenceLut.file}`,
      import.meta.url,
    ),
  );
  const baseline = await readFile(
    new URL(
      "../../public/hybrid/vintage-hybrid-fixture-v1/lut/amber-33.rgb16le",
      import.meta.url,
    ),
  );
  const lut = readLut(Uint8Array.from(bytes).buffer, referenceLut.size);
  const reference = compileLut(lut, "tetrahedral");
  const amber = compileLut(
    readLut(Uint8Array.from(baseline).buffer, 33),
    "tetrahedral",
  );
  const mapped = (rgb: Rgb, apply = reference) => {
    const result: Rgb = [...rgb];
    apply(result, 0.5, 0.5);
    return result;
  };
  let previous: Rgb = [-1, -1, -1];
  for (let level = 0; level <= 255; level++) {
    const current = mapped([level, level, level]);
    for (const channel of [0, 1, 2] as const)
      assert.ok(current[channel] >= previous[channel]);
    previous = current;
  }
  const print = mapped([180, 179, 171]);
  const old = mapped([180, 179, 171], amber);
  assert.ok(print[1] < old[1] - 25 && print[2] < old[2] - 55);
  const shadow = mapped([40, 40, 40]);
  assert.ok(shadow[0] > shadow[1] && shadow[1] > shadow[2] && shadow[2] > 0);
  const skin = mapped([213, 146, 121]);
  const pink = mapped([210, 121, 159]);
  const teal = mapped([80, 176, 161]);
  assert.ok(skin[0] > skin[1] && skin[1] > skin[2] && skin[0] < 250);
  assert.ok(pink[0] - pink[1] > 45 && pink[2] > pink[1] - 20);
  assert.ok(teal[1] > teal[0] && teal[2] > teal[0]);
  const source = Uint8ClampedArray.of(180, 179, 171, 118);
  const filtered = new Uint8ClampedArray(4);
  const target = new Uint8ClampedArray(4);
  const lutEffect = hybridReferenceCandidate.effects[0];
  assert.ok(lutEffect);
  const cleanLut = { ...hybridReferenceCandidate, effects: [lutEffect] };
  compilePreset(cleanLut, 3, { width: 1, height: 1 }, undefined, {
    reference33: lut,
  })(source, filtered);
  assert.deepEqual(filtered, new Uint8ClampedArray([...print, 118]));
  blendIntensity(source, filtered, target, 100);
  assert.deepEqual(target, filtered);
  blendIntensity(source, filtered, target, 0);
  assert.deepEqual(target, source);
});
