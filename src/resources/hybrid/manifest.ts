export const hybridPack = "vintage-hybrid-fixture-v1";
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

export type ResourceId = keyof typeof hybridManifest;
export type LutId = "lut17" | "lut33";
export type PlaneId = Exclude<ResourceId, LutId>;
