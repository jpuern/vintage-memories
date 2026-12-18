import type { Preset } from "../engine/effects.ts";
import {
  createVintageSession,
  type PreviewSource,
} from "../engine/vintage-preview.ts";
import { createHybridCache } from "../resources/hybrid/cache.ts";
import { authoredHybridPack } from "../resources/hybrid/manifest.ts";

export type WorkerRequest =
  | { kind: "source"; source: PreviewSource }
  | { kind: "render" | "thumbnail"; intensity: number; preset: Preset };
export type WorkerResult =
  { pixels: Uint8ClampedArray<ArrayBuffer> } | { error: true };

// Define just the worker APIs used here so the core project can keep its Window DOM types.
const port = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResult, transfer?: Transferable[]): void;
};

let session: ReturnType<typeof createVintageSession> | undefined;

const resources = createHybridCache();

port.onmessage = async ({ data }) => {
  try {
    if (data.kind === "source") {
      resources.clear();
      session = createVintageSession(data.source);
      return;
    }
    if (!session) {
      throw new Error("A prévia ainda não tem uma foto.");
    }
    const { intensity, preset } = data;
    const loaded = session.needsPreparation(intensity, preset)
      ? await resources.load(preset)
      : undefined;
    const pixels = session.render(intensity, preset, loaded);
    port.postMessage({ pixels }, [pixels.buffer]);
  } catch {
    port.postMessage({ error: true });
  } finally {
    if (
      data.kind !== "source" &&
      data.preset.hybridPack === authoredHybridPack &&
      !data.preset.configurationKey
    )
      resources.clear();
  }
};
