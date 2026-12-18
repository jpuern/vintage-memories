import assert from "node:assert/strict";
import test from "node:test";
import {
  calibrationPreset,
  hybridReferenceCandidate,
  initialCalibration,
  vintageFinalCandidate,
} from "../../src/engine/calibration.ts";
import { officialPresets } from "../../src/engine/catalog.ts";
import {
  authoredHybridOptions,
  hybridOptions,
} from "../../src/engine/hybrid-options.ts";
import { vintageClassic } from "../../src/engine/vintage-classic.ts";
import { vintageOptions } from "../../src/engine/vintage-variations.ts";
import {
  exportFilename,
  jpegBackground,
  jpegQuality,
} from "../../src/image/export-settings.ts";

test("nomeia cada variante e estágio nos dois formatos", () => {
  const presets = [
    ...officialPresets,
    ...vintageOptions,
    ...hybridOptions,
    ...authoredHybridOptions,
    hybridReferenceCandidate,
    vintageFinalCandidate,
  ];
  const tags = [
    "vintage-classic",
    "kodak-1970",
    "polaroid",
    "retro-1990",
    "classic-black-and-white",
    "cinematic-vintage",
    "vintage-classic-v1",
    "soft-vintage",
    "classic-amber",
    "antique-print",
    "hybrid-synthetic-lut",
    "hybrid-synthetic-lut-grain",
    "hybrid-synthetic-lut-paper",
    "hybrid-synthetic-full",
    "hybrid-autoral-lut",
    "hybrid-autoral-lut-grain",
    "hybrid-autoral-lut-paper",
    "hybrid-autoral-full",
    "hybrid-reference-candidate",
    "vintage-classic-final-candidate",
  ];
  assert.equal(presets.length, tags.length);
  for (const [index, preset] of presets.entries()) {
    assert.equal(
      exportFilename("Foto antiga.webp", "image/jpeg", preset, 85),
      `Foto antiga-${tags[index]}-85.jpg`,
    );
    assert.equal(
      exportFilename("Foto antiga.png", "image/png", preset, 100),
      `Foto antiga-${tags[index]}-100.png`,
    );
  }
});

test("normaliza nomes e evita extensões repetidas", () => {
  assert.equal(
    exportFilename(
      "meu a\u0301lbum.2024.JPG.webp",
      "image/jpeg",
      vintageClassic,
      85,
    ),
    "meu álbum.2024-vintage-classic-85.jpg",
  );
  assert.equal(
    exportFilename(".png", "image/png", vintageClassic, 0),
    "foto-vintage-classic-0.png",
  );
  assert.equal(
    exportFilename("a:b/c?.png", "image/png", vintageClassic, 100),
    "a-b-c-vintage-classic-100.png",
  );
  const name = exportFilename(
    `\u202E${"珈".repeat(200)}.png`,
    "image/png",
    vintageClassic,
    100,
  );
  assert.ok(Buffer.byteLength(name) < 150);
  assert.ok(!name.includes("\u202E"));
});

test("identifica parâmetros determinísticos e distingue configurações do laboratório", () => {
  const parameters = initialCalibration();
  const first = calibrationPreset(parameters);
  assert.match(
    exportFilename("foto.png", "image/png", first, 100),
    /^foto-calibration-lab-[0-9a-f]{12}-100\.png$/,
  );
  assert.equal(
    first.exportTag,
    calibrationPreset(initialCalibration()).exportTag,
  );
  parameters.values.amber += 1;
  assert.notEqual(first.exportTag, calibrationPreset(parameters).exportTag);
});

test("JPEG começa em 95% e usa fundo branco", () => {
  assert.equal(jpegQuality, 0.95);
  assert.equal(jpegBackground, "#ffffff");
});
