import type { Effect, Preset, ToneParameters } from "./effects.ts";
import type { SplitToneParameters } from "./split-tone.ts";
import { vintageClassic } from "./vintage-classic.ts";

const neutralGrade = {
  brightness: 0,
  contrast: 1,
  saturation: 1,
  temperature: 0,
  sepia: 0,
  fade: 0,
  shadows: 0,
  highlights: 0,
  grade: { shadows: [0, 0, 0], midtones: [0, 0, 0], highlights: [0, 0, 0] },
} satisfies Omit<ToneParameters, "curve">;

function colorFilm(
  grading: Pick<
    SplitToneParameters,
    "curve" | "grade" | "saturation" | "chromaProtection"
  >,
): Effect {
  return {
    ...neutralGrade,
    ...grading,
    kind: "split-tone",
    greenCorrection: 0,
  };
}

const kodak1970: Preset = {
  id: "kodak-1970",
  name: "Kodak 1970",
  description:
    "Filme colorido quente, com sombras levemente lavadas, cores vivas e realces suaves.",
  version: 1,
  intensity: vintageClassic.intensity,
  effects: [
    colorFilm({
      saturation: 1.12,
      chromaProtection: 0.42,
      curve: [
        [0, 0.041],
        [0.15, 0.149],
        [0.48, 0.508],
        [0.76, 0.807],
        [1, 0.974],
      ],
      grade: {
        shadows: [1, 3, 3],
        midtones: [14, 3, -12],
        highlights: [8, 3, -9],
      },
    }),
    { kind: "grain", strength: 14, scale: 980, variation: 0.57 },
  ],
};

const polaroid: Preset = {
  id: "polaroid",
  name: "Polaroid",
  description:
    "Impressão instantânea de cores suaves e com margem branca mais larga na base.",
  version: 1,
  intensity: vintageClassic.intensity,
  frame: { side: 0.049, top: 0.048, bottom: 0.135, color: "#f8f5ed" },
  effects: [
    colorFilm({
      saturation: 0.66,
      chromaProtection: 0.3,
      curve: [
        [0, 0.071],
        [0.2, 0.234],
        [0.53, 0.567],
        [0.8, 0.807],
        [1, 0.955],
      ],
      grade: {
        shadows: [-1, 4, 9],
        midtones: [9, 4, 2],
        highlights: [7, 3, -3],
      },
    }),
    { kind: "grain", strength: 9, scale: 880, variation: 0.41 },
  ],
};

const retro1990: Preset = {
  id: "retro-1990",
  name: "Retro 1990",
  description:
    "Câmera compacta com contraste de flash, sombras frias, grão visível e pequenas marcas.",
  version: 1,
  intensity: vintageClassic.intensity,
  effects: [
    colorFilm({
      saturation: 1.17,
      chromaProtection: 0.41,
      curve: [
        [0, 0.013],
        [0.18, 0.118],
        [0.46, 0.472],
        [0.72, 0.813],
        [1, 0.989],
      ],
      grade: {
        shadows: [-7, -1, 14],
        midtones: [5, -4, 9],
        highlights: [2, 4, 7],
      },
    }),
    { kind: "grain", strength: 25, scale: 740, variation: 0.81 },
    { kind: "vignette", start: 0.74, strength: 0.15, warmBias: 0 },
    {
      kind: "dust",
      count: 42,
      radius: [0.00036, 0.00108],
      length: [0, 0],
      opacity: 0.22,
      edgeBias: 0.42,
      tint: [230, 228, 211],
    },
  ],
};

const classicBlackWhite: Preset = {
  id: "classic-black-and-white",
  name: "Classic Black & White",
  description:
    "Preto e branco com resposta de filme, pretos profundos e ombro suave nos brancos.",
  version: 1,
  intensity: vintageClassic.intensity,
  effects: [
    { kind: "monochrome", channels: [0.36, 0.51, 0.13] },
    {
      ...neutralGrade,
      kind: "tone",
      curve: [
        [0, 0.027],
        [0.16, 0.118],
        [0.48, 0.472],
        [0.76, 0.823],
        [1, 0.977],
      ],
    },
    {
      kind: "grain",
      strength: 19,
      scale: 875,
      variation: 0.65,
      monochrome: true,
    },
  ],
};

const cinematicVintage: Preset = {
  id: "cinematic-vintage",
  name: "Cinematic Vintage",
  description:
    "Sombras verde-azuladas, realces dourados e contraste suave nas extremidades.",
  version: 1,
  intensity: vintageClassic.intensity,
  effects: [
    colorFilm({
      saturation: 0.8,
      chromaProtection: 0.53,
      curve: [
        [0, 0.032],
        [0.17, 0.125],
        [0.49, 0.469],
        [0.76, 0.794],
        [1, 0.966],
      ],
      grade: {
        shadows: [-9, 8, 12],
        midtones: [5, 1, -3],
        highlights: [13, 4, -11],
      },
    }),
    { kind: "grain", strength: 8, scale: 1080, variation: 0.48 },
    { kind: "vignette", start: 0.68, strength: 0.12, warmBias: 0.02 },
  ],
};

export const officialPresets = [
  vintageClassic,
  kodak1970,
  polaroid,
  retro1990,
  classicBlackWhite,
  cinematicVintage,
] as const;
