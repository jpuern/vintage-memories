import assert from "node:assert/strict";
import test from "node:test";
import {
  exportFilename,
  jpegBackground,
  jpegQuality,
} from "../../src/image/export-settings.ts";

test("gera nome no formato escolhido e mantém o nome legível", () => {
  assert.equal(
    exportFilename("meu álbum.2024.webp", "image/jpeg"),
    "meu álbum.2024-vintage.jpg",
  );
  assert.equal(
    exportFilename("Foto antiga", "image/png"),
    "Foto antiga-vintage.png",
  );
  assert.equal(exportFilename(".png", "image/png"), "foto-vintage.png");
  assert.equal(exportFilename("a:b/c?.png", "image/png"), "a-b-c--vintage.png");
});

test("JPEG começa em 95% e usa fundo branco", () => {
  assert.equal(jpegQuality, 0.95);
  assert.equal(jpegBackground, "#ffffff");
});
