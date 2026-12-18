import assert from "node:assert/strict";
import test from "node:test";
import { compileTone } from "../../src/engine/color.ts";
import type {
  Effect,
  Preset,
  Rgb,
  ToneParameters,
} from "../../src/engine/effects.ts";
import { blendIntensity, compilePreset } from "../../src/engine/pipeline.ts";
import { vintageClassicV1 as vintageClassic } from "../../src/engine/vintage-classic-v1.ts";
import { seedPhoto } from "../../src/image/photo-seed.ts";

const scene = { width: 160, height: 112 };

function gradient(width: number, height: number) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < pixels.length; index += 4) {
    const level = (((index / 4) % width) / Math.max(1, width - 1)) * 255;
    pixels.set([level, level, level, 255], index);
  }
  return pixels;
}

function filter(
  preset: Preset,
  input: Uint8ClampedArray,
  size = scene,
  seed = 1939,
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(input.length);
  compilePreset(preset, seed, size)(input, output);
  return output;
}

test("o Vintage Classic v1 mantém sua intensidade e ordem de efeitos", () => {
  assert.equal(vintageClassic.id, "vintage-classic-v1");
  assert.equal(vintageClassic.patternFamily, "vintage-classic:1");
  assert.equal(vintageClassic.version, 1);
  assert.ok(vintageClassic.name && vintageClassic.description);
  assert.deepEqual(vintageClassic.intensity, {
    min: 0,
    max: 100,
    default: 85,
    step: 1,
  });
  assert.deepEqual(
    vintageClassic.effects.map(({ kind }) => kind),
    [
      "tone",
      "paper",
      "grain",
      "vignette",
      "stains",
      "dust",
      "scratches",
      "borders",
    ],
  );
});

for (const effect of vintageClassic.effects) {
  test(`aplica ${effect.kind} isoladamente com diferença mensurável e alfa intacto`, () => {
    const source = gradient(scene.width, scene.height);
    const result = filter({ ...vintageClassic, effects: [effect] }, source);
    let changed = 0;
    for (let index = 0; index < result.length; index += 4) {
      if (
        result[index] !== source[index] ||
        result[index + 1] !== source[index + 1] ||
        result[index + 2] !== source[index + 2]
      ) {
        changed++;
      }
      assert.equal(result[index + 3], source[index + 3]);
    }
    assert.ok(changed > 0, effect.kind);
  });
}

test("respeita a ordem declarada e combina os efeitos", () => {
  const source = gradient(scene.width, scene.height);
  const effects = vintageClassic.effects;
  const result = filter(vintageClassic, source);
  assert.notDeepEqual(
    result,
    filter({ ...vintageClassic, effects: [...effects].reverse() }, source),
  );
  assert.notDeepEqual(
    result,
    filter({ ...vintageClassic, effects: effects.slice(0, 1) }, source),
  );
  assert.deepEqual(result, filter(vintageClassic, source));
  assert.notDeepEqual(result, filter(vintageClassic, source, scene, 1940));
});

test("0% e 100% são exatos e intensidades intermediárias interpolam sem mudar alfa", () => {
  const source = Uint8ClampedArray.of(0, 40, 255, 81);
  const filtered = Uint8ClampedArray.of(200, 80, 15, 81);
  const result = new Uint8ClampedArray(4);
  blendIntensity(source, filtered, result, 0);
  assert.deepEqual(result, source);
  blendIntensity(source, filtered, result, 100);
  assert.deepEqual(result, filtered);
  blendIntensity(source, filtered, result, 25);
  assert.deepEqual([...result], [50, 50, 195, 81]);
  blendIntensity(source, filtered, result, 75);
  assert.deepEqual([...result], [150, 70, 75, 81]);
});

test("preserva pixels invisíveis, alfa parcial e dimensões nos extremos tonais e de proporção", () => {
  for (const size of [
    { width: 64, height: 3 },
    { width: 3, height: 64 },
    { width: 1, height: 1 },
  ]) {
    const source = gradient(size.width, size.height);
    source.set([0, 33, 255, 0], 0);
    if (source.length > 4) {
      source.set([255, 255, 255, 61], 4);
      source.set([0, 0, 0, 193], 8);
    }
    const filtered = filter(vintageClassic, source, size);
    assert.equal(filtered.length, source.length);
    assert.deepEqual(filtered.subarray(0, 4), source.subarray(0, 4));
    assert.equal(filtered[7], source[7]);
    assert.equal(filtered[11], source[11]);
    if (source.length > 4) {
      assert.ok((filtered[4] ?? 0) > (filtered[8] ?? 255));
    }
  }
});

test("faixas reproduzem a renderização inteira, em qualquer ordem", () => {
  const source = gradient(scene.width, scene.height);
  const result = new Uint8ClampedArray(source.length);
  const halfway = 56 * scene.width * 4;
  const render = compilePreset(vintageClassic, 1939, scene);
  render(source.subarray(halfway), result.subarray(halfway), 56);
  render(source.subarray(0, halfway), result.subarray(0, halfway), 0);
  assert.deepEqual(result, filter(vintageClassic, source));
});

test("papel e vinheta mantêm a posição em coordenadas normalizadas entre escalas", () => {
  const effects = vintageClassic.effects.filter(({ kind }) =>
    ["paper", "vignette"].includes(kind),
  ) as readonly Effect[];
  const preset = { ...vintageClassic, effects };
  const frame = { width: 3, height: 5 };
  const scaled = { width: 9, height: 15 };
  const low = filter(preset, new Uint8ClampedArray(3 * 5 * 4).fill(130), frame);
  const high = filter(
    preset,
    new Uint8ClampedArray(9 * 15 * 4).fill(130),
    scaled,
  );
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 3; column++) {
      const a = (row * 3 + column) * 4;
      const b = ((row * 3 + 1) * 9 + column * 3 + 1) * 4;
      assert.deepEqual(low.subarray(a, a + 4), high.subarray(b, b + 4));
    }
  }
});

test("a seed depende do conteúdo e ignora o nome do arquivo", async () => {
  const { signal } = new AbortController();
  const a = await seedPhoto(new File(["vintage"], "a.jpg"), signal);
  const b = await seedPhoto(new File(["vintage"], "b.webp"), signal);
  const c = await seedPhoto(new File(["vintAge"], "a.jpg"), signal);
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("os controles de cor podem ser aplicados independentemente", () => {
  const neutral: ToneParameters = {
    brightness: 0,
    contrast: 1,
    saturation: 1,
    temperature: 0,
    sepia: 0,
    fade: 0,
    shadows: 0,
    highlights: 0,
    curve: [
      [0, 0],
      [1, 1],
    ],
    grade: { shadows: [0, 0, 0], midtones: [0, 0, 0], highlights: [0, 0, 0] },
  };
  const samples: readonly Rgb[] = [
    [15, 25, 36],
    [92, 123, 167],
    [219, 228, 237],
  ];
  const knobs: Partial<ToneParameters>[] = [
    { brightness: 0.04 },
    { contrast: 0.8 },
    { saturation: 0 },
    { temperature: 0.7 },
    { sepia: 0.6 },
    { fade: 0.13 },
    { shadows: 0.04 },
    { highlights: -0.07 },
    {
      curve: [
        [0, 0],
        [0.5, 0.55],
        [1, 1],
      ],
    },
    { grade: { ...neutral.grade, midtones: [9, 0, -8] } },
  ];

  const render = (parameters: ToneParameters) =>
    samples.map((sample) => {
      const copy: Rgb = [...sample];
      compileTone(parameters)(copy, 0.5, 0.5);
      return copy.map(Math.round);
    });
  assert.deepEqual(render(neutral), samples);
  for (const knob of knobs) {
    assert.notDeepEqual(
      render({ ...neutral, ...knob }),
      samples,
      Object.keys(knob).join(","),
    );
  }
});
