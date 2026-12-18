import assert from "node:assert/strict";
import test from "node:test";
import {
  constrain,
  contain,
  maxViewerZoom,
  zoomAt,
} from "../../src/editor/viewer-geometry.ts";

test("enquadra a imagem inteira em retrato ou paisagem", () => {
  assert.deepEqual(
    contain({ width: 400, height: 600 }, { width: 300, height: 600 }),
    { width: 300, height: 450 },
  );
  assert.deepEqual(
    contain({ width: 400, height: 600 }, { width: 800, height: 300 }),
    { width: 200, height: 300 },
  );
});

test("preserva o ponto entre os dedos e limita os extremos do zoom", () => {
  const view = { scale: 1, x: 0, y: 0 };
  assert.deepEqual(zoomAt(view, 2, { x: 40, y: -15 }, { x: 60, y: -5 }), {
    scale: 2,
    x: -20,
    y: 25,
  });
  assert.equal(zoomAt(view, 12, { x: 0, y: 0 }).scale, maxViewerZoom);
  assert.equal(zoomAt(view, 0.3, { x: 0, y: 0 }).scale, 1);
});

test("limita o deslocamento às bordas e centraliza um eixo mais curto", () => {
  assert.deepEqual(
    constrain(
      { scale: 2, x: 75, y: -600 },
      { width: 140, height: 370 },
      { width: 320, height: 450 },
    ),
    { scale: 2, x: 0, y: -145 },
  );
});
