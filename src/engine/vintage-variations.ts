import type { Effect, Preset } from "./effects.ts";
import type { SplitToneParameters } from "./split-tone.ts";
import { vintageClassicV1 } from "./vintage-classic-v1.ts";

type Variation = {
  id: string;
  name: string;
  description: string;
  tone: Partial<SplitToneParameters>;
  paper: number;
  grain: number;
  vignette: number;
  wear: Extract<Effect, { kind: "print-wear" }>;
  markStrength: number;
};

const baseTone: SplitToneParameters = {
  brightness: 0,
  contrast: 1.06,
  saturation: 0.78,
  temperature: 0.43,
  sepia: 0.18,
  fade: 0.012,
  shadows: 0.001,
  highlights: -0.015,
  curve: [
    [0, 0.04],
    [0.17, 0.129],
    [0.44, 0.422],
    [0.73, 0.742],
    [1, 0.978],
  ],
  grade: {
    shadows: [5, -1, -5],
    midtones: [19, -1, -9],
    highlights: [11, 1, -8],
  },
  chromaProtection: 0.61,
  greenCorrection: 0.17,
};

function makeVariation(settings: Variation): Preset {
  const marks = settings.markStrength;
  return {
    id: settings.id,
    name: settings.name,
    description: settings.description,
    version: 2,
    patternFamily: "vintage-classic-experiments:2",
    intensity: vintageClassicV1.intensity,
    effects: [
      { kind: "split-tone", ...baseTone, ...settings.tone },
      { kind: "fibers", strength: settings.paper, scale: 218 },
      { kind: "grain", strength: settings.grain, scale: 960, variation: 0.7 },
      {
        kind: "vignette",
        start: 0.55,
        strength: settings.vignette,
        warmBias: 0.05,
      },
      {
        kind: "dust",
        count: 76,
        radius: [0.00038, 0.00135],
        length: [0, 0],
        edgeBias: 0.81,
        opacity: 0.36 * marks,
        tint: [231, 211, 180],
      },
      {
        kind: "scratches",
        count: 19,
        radius: [0.0004, 0.00093],
        length: [0.008, 0.112],
        edgeBias: 0.97,
        opacity: 0.54 * marks,
        tint: [238, 220, 189],
      },
      {
        kind: "stains",
        count: 6,
        radius: [0.008, 0.023],
        length: [0, 0],
        edgeBias: 1,
        opacity: 0.14 * marks,
        tint: [154, 106, 77],
      },
      settings.wear,
    ],
  };
}

export const vintageOptions: readonly Preset[] = [
  vintageClassicV1,
  makeVariation({
    id: "soft-vintage",
    name: "Soft Vintage",
    description: "Calor suave, mais cor original e desgaste discreto.",
    tone: {
      contrast: 1.015,
      saturation: 0.89,
      temperature: 0.29,
      sepia: 0.1,
      chromaProtection: 0.78,
      curve: [
        [0, 0.033],
        [0.17, 0.155],
        [0.44, 0.435],
        [0.73, 0.738],
        [1, 0.98],
      ],
      grade: {
        shadows: [3, 0, -3],
        midtones: [10, 0, -5],
        highlights: [7, 1, -5],
      },
    },
    paper: 7,
    grain: 10,
    vignette: 0.1,
    markStrength: 0.47,
    wear: {
      kind: "print-wear",
      width: 0.0037,
      cornerRadius: 0.015,
      chips: 10,
      opacity: 0.48,
      folds: 0,
      tint: [233, 214, 183],
    },
  }),
  makeVariation({
    id: "classic-amber",
    name: "Classic Amber",
    description: "Âmbar nos meios-tons, sombras castanhas e desgaste moderado.",
    tone: {},
    paper: 10,
    grain: 13,
    vignette: 0.19,
    markStrength: 0.8,
    wear: {
      kind: "print-wear",
      width: 0.0074,
      cornerRadius: 0.028,
      chips: 17,
      opacity: 0.71,
      folds: 0.58,
      tint: [235, 210, 172],
    },
  }),
  makeVariation({
    id: "antique-print",
    name: "Antique Print",
    description:
      "Impressão com abrasão mais visível, dobras e cantos assimétricos.",
    tone: {
      contrast: 1.085,
      saturation: 0.69,
      temperature: 0.46,
      sepia: 0.23,
      chromaProtection: 0.56,
      grade: {
        shadows: [7, -2, -6],
        midtones: [22, -2, -12],
        highlights: [12, 1, -9],
      },
    },
    paper: 13,
    grain: 16,
    vignette: 0.23,
    markStrength: 1,
    wear: {
      kind: "print-wear",
      width: 0.012,
      cornerRadius: 0.041,
      chips: 23,
      opacity: 0.85,
      folds: 0.95,
      tint: [239, 208, 166],
    },
  }),
];
