import { authoredHybridPack } from "../resources/hybrid/manifest.ts";
import type { Effect, Preset } from "./effects.ts";
import { vintageClassicV1 } from "./vintage-classic-v1.ts";

const lut: Effect = {
  kind: "lut3d",
  resource: "lut33",
  interpolation: "tetrahedral",
};
const grain: Effect = {
  kind: "grain",
  strength: 13,
  scale: 880,
  variation: 0.64,
};
const paper: Effect = {
  kind: "surface-overlay",
  resource: "paper",
  placement: "surface",
  mode: "soft-light",
  tint: [255, 255, 255],
  opacity: 0.59,
};
const full: readonly Effect[] = [
  lut,
  grain,
  paper,
  { kind: "vignette", start: 0.52, strength: 0.23, warmBias: 0.05 },
  {
    kind: "surface-overlay",
    resource: "edges",
    placement: "edge",
    mode: "normal",
    tint: [238, 210, 166],
    opacity: 0.75,
  },
  {
    kind: "surface-overlay",
    resource: "corners",
    placement: "corner",
    mode: "normal",
    tint: [236, 208, 167],
    opacity: 0.72,
  },
  {
    kind: "surface-overlay",
    resource: "creases",
    placement: "crease",
    mode: "multiply",
    tint: [110, 78, 58],
    opacity: 0.42,
  },
  {
    kind: "surface-overlay",
    resource: "creases",
    placement: "crease",
    mode: "screen",
    tint: [223, 193, 152],
    opacity: 0.49,
    creaseLight: true,
  },
  {
    kind: "surface-overlay",
    resource: "dust",
    placement: "dust",
    mode: "screen",
    tint: [216, 193, 158],
    opacity: 0.3,
  },
];

function stage(
  id: string,
  name: string,
  suffix: string,
  effects: readonly Effect[],
): Preset {
  return {
    id,
    exportTag: `hybrid-synthetic-${suffix}`,
    name,
    effects,
    version: 1,
    description: "Vintage Classic Hybrid com recursos sintéticos de avaliação.",
    patternFamily: "vintage-hybrid-fixture:1",
    intensity: vintageClassicV1.intensity,
  };
}

export const hybridOptions = [
  stage("hybrid-lut", "Hybrid · LUT", "lut", [lut]),
  stage("hybrid-grain", "Hybrid · LUT + grão", "lut-grain", [lut, grain]),
  stage("hybrid-paper", "Hybrid · LUT + papel", "lut-paper", [lut, paper]),
  stage("hybrid-full", "Hybrid · composição completa", "full", full),
] as const;

export const authoredHybridOptions = hybridOptions.map((preset) => ({
  ...preset,
  id: preset.id.replace("hybrid-", "hybrid-authored-"),
  exportTag: preset.exportTag?.replace("synthetic", "autoral"),
  name: preset.name.replace("Hybrid", "Hybrid autoral"),
  description:
    "Vintage Classic Hybrid com recursos gráficos autorais de avaliação.",
  hybridPack: authoredHybridPack,
})) satisfies readonly Preset[];
