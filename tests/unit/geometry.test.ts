import assert from "node:assert/strict";
import test from "node:test";
import { fitWithinMaxEdge } from "../../src/engine/geometry.ts";
import { imageLimits } from "../../src/image/limits.ts";

test("encaixa fotos horizontais e verticais mantendo a proporção", () => {
  const maxEdge = imageLimits.previewMaxEdge;
  assert.deepEqual(fitWithinMaxEdge({ width: 4032, height: 3024 }, maxEdge), {
    width: 1280,
    height: 960,
  });
  assert.deepEqual(fitWithinMaxEdge({ width: 3024, height: 4032 }, maxEdge), {
    width: 960,
    height: 1280,
  });
});

test("mantém imagens pequenas e preserva ao menos um pixel em cada eixo", () => {
  const maxEdge = imageLimits.previewMaxEdge;
  assert.deepEqual(fitWithinMaxEdge({ width: 640, height: 480 }, maxEdge), {
    width: 640,
    height: 480,
  });
  assert.deepEqual(fitWithinMaxEdge({ width: 1, height: 8000 }, maxEdge), {
    width: 1,
    height: 1280,
  });
});

test("rejeita dimensões inválidas", () => {
  assert.throws(
    () => fitWithinMaxEdge({ width: 0, height: 480 }, 1280),
    RangeError,
  );
  assert.throws(
    () => fitWithinMaxEdge({ width: 640, height: 480.5 }, 1280),
    RangeError,
  );
  assert.throws(
    () => fitWithinMaxEdge({ width: 640, height: 480 }, Infinity),
    RangeError,
  );
});
