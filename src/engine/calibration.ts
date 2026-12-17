import {
  authoredHybridPack,
  referenceLutId,
} from "../resources/hybrid/manifest.ts";
import type { Effect, Preset } from "./effects.ts";
import { vintageClassic } from "./vintage-classic.ts";

export const calibrationId = "calibration-lab";

export const calibrationLayers = {
  lut: "LUT de referência",
  tone: "Ajustes tonais",
  grain: "Grão fotográfico",
  paper: "Papel fotográfico",
  vignette: "Vinheta",
  edges: "Abrasão das bordas",
  corners: "Desgaste dos cantos",
  creases: "Vincos e rachaduras",
  dust: "Poeira e arranhões",
} as const;

type Layer = keyof typeof calibrationLayers;

export const calibrationControls = {
  amber: {
    layer: "tone",
    label: "Temperatura âmbar",
    min: -120,
    max: 120,
    initial: 0,
  },
  sepia: { layer: "tone", label: "Sépia", min: 0, max: 100, initial: 0 },
  saturation: {
    layer: "tone",
    label: "Saturação",
    min: 0,
    max: 155,
    initial: 100,
  },
  contrast: {
    layer: "tone",
    label: "Contraste",
    min: 45,
    max: 165,
    initial: 100,
  },
  curve: {
    layer: "tone",
    label: "Curva tonal",
    min: -100,
    max: 100,
    initial: 0,
  },
  fade: { layer: "tone", label: "Fade", min: 0, max: 45, initial: 0 },
  grain: { layer: "grain", label: "Granulação", min: 0, max: 70, initial: 28 },
  paper: {
    layer: "paper",
    label: "Intensidade do papel",
    min: 0,
    max: 650,
    initial: 270,
  },
  vignette: {
    layer: "vignette",
    label: "Força da vinheta",
    min: 0,
    max: 85,
    initial: 46,
  },
  edges: {
    layer: "edges",
    label: "Desgaste das bordas",
    min: 0,
    max: 300,
    initial: 156,
  },
  edgeScale: {
    layer: "edges",
    label: "Escala das bordas",
    min: 30,
    max: 380,
    initial: 207,
  },
  corners: {
    layer: "corners",
    label: "Desgaste dos cantos",
    min: 0,
    max: 300,
    initial: 139,
  },
  cornerScale: {
    layer: "corners",
    label: "Escala dos cantos",
    min: 30,
    max: 290,
    initial: 145,
  },
  creases: {
    layer: "creases",
    label: "Vincos e rachaduras",
    min: 0,
    max: 350,
    initial: 166,
  },
  dust: {
    layer: "dust",
    label: "Poeira e arranhões",
    min: 0,
    max: 400,
    initial: 125,
  },
  opacity: {
    layer: "global",
    label: "Opacidade das camadas de superfície",
    min: 0,
    max: 175,
    initial: 100,
  },
} as const satisfies Record<
  string,
  {
    layer: Layer | "global";
    label: string;
    min: number;
    max: number;
    initial: number;
  }
>;

type Control = keyof typeof calibrationControls;
export const calibrationLayerKeys = Object.keys(calibrationLayers) as Layer[];
export const calibrationControlKeys = Object.keys(
  calibrationControls,
) as Control[];

export interface CalibrationParameters {
  layers: Record<Layer, boolean>;
  values: Record<Control, number>;
}

export const defaultCalibrationIntensity = 100;

export function initialCalibration(): CalibrationParameters {
  return {
    layers: Object.fromEntries(
      calibrationLayerKeys.map((key) => [key, true]),
    ) as CalibrationParameters["layers"],
    values: Object.fromEntries(
      calibrationControlKeys.map((key) => [
        key,
        calibrationControls[key].initial,
      ]),
    ) as CalibrationParameters["values"],
  };
}

function canonical(parameters: CalibrationParameters): CalibrationParameters {
  return {
    layers: Object.fromEntries(
      calibrationLayerKeys.map((key) => [key, parameters.layers[key]]),
    ) as CalibrationParameters["layers"],
    values: Object.fromEntries(
      calibrationControlKeys.map((key) => [key, parameters.values[key]]),
    ) as CalibrationParameters["values"],
  };
}

export function serializeCalibration(
  parameters: CalibrationParameters,
  intensity: number,
): string {
  return JSON.stringify(
    { version: 1, intensity, ...canonical(parameters) },
    null,
    2,
  );
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validNumber(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

export function parseCalibration(text: string): {
  parameters: CalibrationParameters;
  intensity: number;
} {
  const raw: unknown = JSON.parse(text);
  if (
    !record(raw) ||
    raw.version !== 1 ||
    !validNumber(raw.intensity, 0, 100) ||
    !record(raw.layers) ||
    !record(raw.values)
  ) {
    throw new Error("Estrutura ou versão de calibração incompatível.");
  }
  const parameters = initialCalibration();
  for (const key of calibrationLayerKeys) {
    const enabled = raw.layers[key];
    if (typeof enabled !== "boolean")
      throw new Error(`Camada inválida: ${calibrationLayers[key]}.`);
    parameters.layers[key] = enabled;
  }
  for (const key of calibrationControlKeys) {
    const definition = calibrationControls[key];
    const value = raw.values[key];
    if (!validNumber(value, definition.min, definition.max))
      throw new Error(`Valor inválido: ${definition.label}.`);
    parameters.values[key] = value;
  }
  return { parameters, intensity: raw.intensity };
}

function configurationId(key: string): string {
  let hash = 0xcbf29ce484222325n;
  for (const character of key)
    hash = BigInt.asUintN(
      64,
      (hash ^ BigInt(character.charCodeAt(0))) * 0x100000001b3n,
    );
  return hash.toString(16).padStart(16, "0").slice(-12);
}

function calibratedEffects({
  values: v,
  layers,
}: CalibrationParameters): Effect[] {
  const effects: Effect[] = [];
  if (layers.lut)
    effects.push({
      kind: "lut3d",
      resource: referenceLutId,
      interpolation: "tetrahedral",
    });
  if (
    layers.tone &&
    (v.amber ||
      v.sepia ||
      v.saturation !== 100 ||
      v.contrast !== 100 ||
      v.curve ||
      v.fade)
  ) {
    const bend = (v.curve / 100) * 0.17;
    effects.push({
      kind: "tone",
      brightness: 0,
      contrast: v.contrast / 100,
      saturation: v.saturation / 100,
      temperature: v.amber / 100,
      sepia: v.sepia / 100,
      fade: v.fade / 100,
      shadows: 0,
      highlights: 0,
      curve: [
        [0, 0],
        [0.25, 0.25 - bend],
        [0.5, 0.5],
        [0.75, 0.75 + bend],
        [1, 1],
      ],
      grade: { shadows: [0, 0, 0], midtones: [0, 0, 0], highlights: [0, 0, 0] },
    });
  }
  if (layers.grain && v.grain)
    effects.push({
      kind: "grain",
      strength: v.grain,
      scale: 790,
      variation: 0.78,
    });
  if (layers.vignette && v.vignette)
    effects.push({
      kind: "vignette",
      start: 0.43,
      strength: v.vignette / 100,
      warmBias: 0.14,
    });

  // Keep the fibers and exposed paper at the surface of the darkened print.
  const surface: ReadonlyArray<
    Extract<Effect, { kind: "surface-overlay" }> & { amount: number }
  > = [
    {
      kind: "surface-overlay",
      resource: "paper",
      placement: "surface",
      mode: "soft-light",
      tint: [255, 255, 255],
      opacity: 0.84,
      amount: v.paper,
    },
    {
      kind: "surface-overlay",
      resource: "edges",
      placement: "edge",
      mode: "normal",
      tint: [242, 212, 161],
      opacity: 0.88,
      amount: v.edges,
      scale: v.edgeScale / 100,
    },
    {
      kind: "surface-overlay",
      resource: "corners",
      placement: "corner",
      mode: "normal",
      tint: [238, 204, 151],
      opacity: 0.84,
      amount: v.corners,
      scale: v.cornerScale / 100,
    },
    {
      kind: "surface-overlay",
      resource: "creases",
      placement: "crease",
      mode: "multiply",
      tint: [105, 70, 48],
      opacity: 0.57,
      amount: v.creases,
      scale: 1.26,
    },
    {
      kind: "surface-overlay",
      resource: "creases",
      placement: "crease",
      mode: "screen",
      tint: [235, 209, 166],
      opacity: 0.72,
      amount: v.creases,
      scale: 1.26,
      creaseLight: true,
    },
    {
      kind: "surface-overlay",
      resource: "dust",
      placement: "dust",
      mode: "screen",
      tint: [218, 194, 154],
      opacity: 0.52,
      amount: v.dust,
    },
  ];
  for (const { amount, ...effect } of surface) {
    if (layers[effect.resource] && amount && v.opacity)
      effects.push({
        ...effect,
        opacity: (effect.opacity * v.opacity) / 100,
        gain: amount / 100,
      });
  }
  return effects;
}

const referenceBase = {
  hybridPack: authoredHybridPack,
  version: 1,
  description:
    "Avaliação de uma gradação âmbar e do desgaste de uma impressão envelhecida.",
  patternFamily: "vintage-hybrid-fixture:1",
  intensity: vintageClassic.intensity,
} satisfies Pick<
  Preset,
  "hybridPack" | "version" | "description" | "patternFamily" | "intensity"
>;

export const hybridReferenceCandidate: Preset = {
  ...referenceBase,
  id: "hybrid-reference-candidate",
  name: "Hybrid Reference Candidate",
  effects: calibratedEffects(initialCalibration()),
};

export function calibrationPreset(parameters: CalibrationParameters): Preset {
  const configurationKey = JSON.stringify({
    version: 1,
    ...canonical(parameters),
  });
  return {
    ...referenceBase,
    id: calibrationId,
    name: "Calibration Lab",
    configurationKey,
    exportTag: `calibration-lab-${configurationId(configurationKey)}`,
    effects: calibratedEffects(parameters),
  };
}
