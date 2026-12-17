import type { Preset } from "../engine/effects.ts";
import {
  createVintageSession,
  type PreviewSource,
} from "../engine/vintage-preview.ts";

export type WorkerRequest =
  | { kind: "source"; source: PreviewSource }
  | { kind: "render"; intensity: number; preset: Preset };
export type WorkerResult =
  { pixels: Uint8ClampedArray<ArrayBuffer> } | { error: true };

// Define just the worker APIs used here so the core project can keep its Window DOM types.
const port = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResult, transfer?: Transferable[]): void;
};

let session: ReturnType<typeof createVintageSession> | undefined;

port.onmessage = ({ data }) => {
  try {
    if (data.kind === "source") {
      session = createVintageSession(data.source);
      return;
    }
    if (!session) {
      throw new Error("A prévia ainda não tem uma foto.");
    }
    const pixels = session.render(data.intensity, data.preset);
    port.postMessage({ pixels }, [pixels.buffer]);
  } catch {
    port.postMessage({ error: true });
  }
};
