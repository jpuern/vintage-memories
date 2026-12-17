export const hybridPack = "vintage-hybrid-fixture-v1";
export const authoredHybridPack = "vintage-hybrid-authored-v1";
export type HybridPack = typeof hybridPack | typeof authoredHybridPack;
export const compressedLimit = 2 * 1024 ** 2;
export const residentLimit = 12 * 1024 ** 2;

export const hybridManifest = {
  lut17: { file: "lut/amber-17.rgb16le", size: 17 },
  lut33: { file: "lut/amber-33.rgb16le", size: 33 },
  paper: {
    file: "paper/fixture-neutral.webp",
    width: 1024,
    height: 1024,
    channel: "red",
  },
  edges: {
    file: "masks/fixture-edges.png",
    width: 1024,
    height: 256,
    channel: "alpha",
  },
  corners: {
    file: "masks/fixture-corners.png",
    width: 512,
    height: 512,
    channel: "alpha",
  },
  creases: {
    file: "masks/fixture-creases.png",
    width: 512,
    height: 256,
    channel: "alpha",
  },
  dust: {
    file: "masks/fixture-dust.png",
    width: 256,
    height: 256,
    channel: "alpha",
  },
} as const;

export const referenceLutId = "reference33";
export const referenceLut = {
  file: "lut/reference-33.rgb16le",
  size: 33,
} as const;
export type ResourceId = keyof typeof hybridManifest | typeof referenceLutId;
export type LutId = "lut17" | "lut33" | typeof referenceLutId;
export type PlaneId = Exclude<ResourceId, LutId>;

export const authoredHybridManifest = {
  lut17: hybridManifest.lut17,
  lut33: hybridManifest.lut33,
  paper: {
    file: "paper/papel-neutro.webp",
    width: 2048,
    height: 2048,
    channel: "red",
  },
  edges: {
    file: "masks/abrasao-bordas.png",
    width: 2048,
    height: 512,
    channel: "alpha",
  },
  corners: {
    file: "masks/cantos-assimetricos.png",
    width: 1024,
    height: 1024,
    channel: "alpha",
  },
  creases: {
    file: "masks/vincos-rachaduras.png",
    width: 1024,
    height: 512,
    channel: "alpha",
  },
  dust: {
    file: "masks/poeira-imperfeicoes.png",
    width: 512,
    height: 512,
    channel: "alpha",
  },
} as const;
