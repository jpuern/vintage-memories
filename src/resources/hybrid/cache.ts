import type { Preset } from "../../engine/effects.ts";
import { mipmaps, type SurfacePlane } from "../../engine/hybrid-sampling.ts";
import { type Lut3D, readLut } from "../../engine/lut3d.ts";
import {
  authoredHybridManifest,
  authoredHybridPack,
  compressedLimit,
  type HybridPack,
  hybridManifest,
  hybridPack,
  type LutId,
  type ResourceId,
  referenceLut,
  referenceLutId,
  residentLimit,
} from "./manifest.ts";

export type HybridResources = Readonly<
  Partial<Record<ResourceId, Lut3D | SurfacePlane>>
>;

async function extractPlane(
  blob: Blob,
  width: number,
  height: number,
  channel: "red" | "alpha",
): Promise<SurfacePlane> {
  let image: ImageBitmap | HTMLImageElement;
  let url: string | undefined;
  let canvas: OffscreenCanvas | HTMLCanvasElement | undefined;
  try {
    if (typeof createImageBitmap === "function") {
      image = await createImageBitmap(blob, { colorSpaceConversion: "none" });
    } else if (typeof document !== "undefined") {
      url = URL.createObjectURL(blob);
      const element = new Image();
      element.src = url;
      await element.decode();
      image = element;
    } else {
      throw new Error("Decoder dos recursos híbridos indisponível.");
    }
    try {
      const actualWidth =
        "naturalWidth" in image ? image.naturalWidth : image.width;
      const actualHeight =
        "naturalHeight" in image ? image.naturalHeight : image.height;
      if (actualWidth !== width || actualHeight !== height) {
        throw new Error("Dimensões inesperadas no recurso híbrido.");
      }
      canvas =
        typeof OffscreenCanvas === "function"
          ? new OffscreenCanvas(width, height)
          : document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context)
        throw new Error("Canvas dos recursos híbridos indisponível.");
      context.drawImage(image, 0, 0);
      const rgba = context.getImageData(0, 0, width, height).data;
      const data = new Uint8Array(width * height);
      const offset = channel === "alpha" ? 3 : 0;
      for (let i = 0; i < data.length; i++) data[i] = rgba[4 * i + offset] ?? 0;
      return { width, height, data };
    } finally {
      if ("close" in image) image.close();
      else image.removeAttribute("src");
    }
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (url) URL.revokeObjectURL(url);
  }
}

export function createHybridCache(signal?: AbortSignal) {
  const decoded: Partial<Record<ResourceId, Lut3D | SurfacePlane>> = {};
  let compressedBytes = 0;
  let residentBytes = 0;
  let activePack: HybridPack | undefined;
  let activeLut: LutId | undefined;

  const clear = () => {
    for (const id of Object.keys(decoded) as ResourceId[]) delete decoded[id];
    compressedBytes = 0;
    residentBytes = 0;
    activePack = undefined;
    activeLut = undefined;
  };

  return {
    clear,
    totals() {
      return { compressedBytes, residentBytes };
    },
    async load(preset: Preset): Promise<HybridResources | undefined> {
      const ids = new Set<ResourceId>();
      let lut: LutId | undefined;
      for (const effect of preset.effects) {
        if (effect.kind === "lut3d") lut = effect.resource;
        if (effect.kind === "lut3d" || effect.kind === "surface-overlay")
          ids.add(effect.resource);
      }
      if (!ids.size) {
        clear();
        return undefined;
      }

      const pack = preset.hybridPack ?? hybridPack;
      if (pack !== activePack || (lut && activeLut && lut !== activeLut))
        clear();
      activePack = pack;
      activeLut = lut ?? activeLut;
      const manifest =
        pack === authoredHybridPack ? authoredHybridManifest : hybridManifest;

      // The host serializes requests. Decode one resource at a time to release its RGBA scratch buffer.
      for (const id of ids) {
        if (decoded[id]) continue;
        signal?.throwIfAborted();
        const item = id === referenceLutId ? referenceLut : manifest[id];
        const assetPack =
          id === referenceLutId
            ? authoredHybridPack
            : "size" in item
              ? hybridPack
              : pack;
        const path = new URL(
          `hybrid/${assetPack}/${item.file}`,
          new URL(import.meta.env.BASE_URL, location.origin),
        );
        const response = await fetch(path, { signal });
        if (!response.ok)
          throw new Error("O pacote híbrido não está disponível.");
        const blob = await response.blob();
        if (compressedBytes + blob.size > compressedLimit)
          throw new Error("Pacote híbrido acima do orçamento comprimido.");
        let asset: Lut3D | SurfacePlane;
        let bytes: number;
        if ("size" in item) {
          asset = readLut(await blob.arrayBuffer(), item.size);
          bytes = asset.values.byteLength;
        } else {
          const plane = await extractPlane(
            blob,
            item.width,
            item.height,
            item.channel,
          );
          if (id === "paper") plane.levels = mipmaps(plane);
          asset = plane;
          bytes =
            plane.levels?.reduce(
              (sum, level) => sum + level.data.byteLength,
              0,
            ) ?? plane.data.byteLength;
        }
        signal?.throwIfAborted();
        if (residentBytes + bytes > residentLimit)
          throw new Error("Pacote híbrido acima do orçamento residente.");
        decoded[id] = asset;
        residentBytes += bytes;
        compressedBytes += blob.size;
      }
      return decoded;
    },
  };
}
