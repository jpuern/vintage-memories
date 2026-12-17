import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizedPixelCenter,
  sampleSeededGrid,
} from "../../src/engine/sampling.ts";

test("amostra a mesma posição relativa em prévias e saídas de diferentes resoluções", () => {
  const preview = sampleSeededGrid(
    42,
    normalizedPixelCenter(1, 3),
    normalizedPixelCenter(1, 5),
    64,
  );
  const exportSample = sampleSeededGrid(
    42,
    normalizedPixelCenter(4, 9),
    normalizedPixelCenter(4, 15),
    64,
  );

  assert.equal(preview, exportSample);
});

test("a amostragem varia com a seed e permanece no intervalo unitário", () => {
  const first = sampleSeededGrid(42, 0.2, 0.4, 64);
  assert.notEqual(first, sampleSeededGrid(43, 0.2, 0.4, 64));
  assert.ok(first >= 0 && first < 1);
});
