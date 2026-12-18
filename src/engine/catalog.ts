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
    "curve" | "grade" | "saturation" | "chromaProtection" | "film"
  >,
): Effect {
  return {
    ...neutralGrade,
    ...grading,
    kind: "split-tone",
    greenCorrection: 0,
  };
}

const kodak1970V1: Preset = {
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

const retro1990V1: Preset = {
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

const cinematicVintageV1: Preset = {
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

// Keep the deterministic fields in the same positions for both revisions.
function filmRevision(
  original: Preset,
  description: string,
  effects: readonly Effect[],
): Preset {
  return {
    ...original,
    version: 2,
    description,
    effects,
    patternFamily: `${original.id}:1`,
  };
}

const kodak1970 = filmRevision(
  kodak1970V1,
  "Filme colorido quente, verdes oliva, sombras levemente abertas e realces de marfim.",
  [
    colorFilm({
      saturation: 1.06,
      chromaProtection: 0.37,
      curve: [
        [0, 0.054],
        [0.18, 0.174],
        [0.43, 0.457],
        [0.7, 0.752],
        [0.89, 0.901],
        [1, 0.952],
      ],
      grade: {
        shadows: [5, 3, 0],
        midtones: [20, 7, -15],
        highlights: [13, 7, -13],
      },
      film: {
        channelMix: [
          [1.015, 0.105, -0.12],
          [0.055, 0.94, 0.005],
          [0.14, -0.1, 0.96],
        ],
        shadowDesaturation: 0.13,
        highlightDesaturation: 0.25,
        chromaCompression: 0.19,
        warmProtection: 0.25,
      },
    }),
    { kind: "grain", strength: 19, scale: 970, variation: 0.65 },
  ],
);

const retro1990 = filmRevision(
  retro1990V1,
  "Foto de câmera compacta revelada em laboratório, com sombras azul-violeta e grão visível.",
  [
    colorFilm({
      saturation: 1.03,
      chromaProtection: 0.38,
      curve: [
        [0, 0.025],
        [0.13, 0.095],
        [0.35, 0.313],
        [0.62, 0.67],
        [0.79, 0.843],
        [0.94, 0.938],
        [1, 0.974],
      ],
      grade: {
        shadows: [-2, -7, 19],
        midtones: [8, -7, 11],
        highlights: [2, 1, 7],
      },
      film: {
        shadowDesaturation: 0.09,
        highlightDesaturation: 0.16,
        chromaCompression: 0.25,
        warmProtection: 0.41,
      },
    }),
    { kind: "grain", strength: 31, scale: 710, variation: 0.83 },
    { kind: "vignette", start: 0.79, strength: 0.07, warmBias: 0 },
    {
      kind: "dust",
      count: 42,
      radius: [0.00036, 0.00108],
      length: [0, 0],
      opacity: 0.17,
      edgeBias: 0.42,
      tint: [230, 228, 211],
    },
  ],
);

const cinematicVintage = filmRevision(
  cinematicVintageV1,
  "Cena analógica com sombras verde-azuladas, meios-tons com cor contida e realces dourados.",
  [
    colorFilm({
      saturation: 0.79,
      chromaProtection: 0.42,
      curve: [
        [0, 0.044],
        [0.14, 0.117],
        [0.38, 0.334],
        [0.6, 0.585],
        [0.82, 0.827],
        [0.94, 0.919],
        [1, 0.944],
      ],
      grade: {
        shadows: [-14, 10, 15],
        midtones: [6, 1, -5],
        highlights: [18, 8, -14],
      },
      film: {
        shadowDesaturation: 0.28,
        highlightDesaturation: 0.12,
        chromaCompression: 0.2,
        warmProtection: 0.73,
      },
    }),
    { kind: "grain", strength: 12, scale: 1040, variation: 0.67 },
    { kind: "vignette", start: 0.66, strength: 0.13, warmBias: 0.02 },
  ],
);

export const filmBaselines = [kodak1970V1, retro1990V1, cinematicVintageV1].map(
  (preset): Preset => ({
    ...preset,
    id: `${preset.id}-v1`,
    name: `${preset.name} v1`,
    patternFamily: `${preset.id}:1`,
  }),
);

export const officialPresets = [
  vintageClassic,
  kodak1970,
  polaroid,
  retro1990,
  classicBlackWhite,
  cinematicVintage,
] as const;
