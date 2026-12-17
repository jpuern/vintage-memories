import { requireImage } from "./import-error.ts";

const windowSize = 128 * 1024;

export class PhotoBytes {
  private readonly blob: Blob;
  private readonly signal?: AbortSignal;
  private start = 0;
  private buffer = new ArrayBuffer(0);

  constructor(blob: Blob, signal?: AbortSignal) {
    this.blob = blob;
    this.signal = signal;
  }

  get size(): number {
    return this.blob.size;
  }

  async read(offset: number, length: number): Promise<DataView> {
    this.signal?.throwIfAborted();
    requireImage(offset >= 0 && length > 0 && offset + length <= this.size);

    if (
      offset < this.start ||
      offset + length > this.start + this.buffer.byteLength
    ) {
      this.buffer = await this.blob
        .slice(offset, offset + Math.max(length, windowSize))
        .arrayBuffer();
      this.start = offset;
    }

    this.signal?.throwIfAborted();
    return new DataView(this.buffer, offset - this.start, length);
  }

  async window(offset: number): Promise<Uint8Array> {
    await this.read(offset, 1);
    return new Uint8Array(this.buffer, offset - this.start);
  }
}

export function fourCC(view: DataView, offset = 0): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );
}

export interface BlobEdit {
  start: number;
  end: number;
  replacement?: Uint8Array<ArrayBuffer>;
}

export interface ParsedPhoto {
  width: number;
  height: number;
  orientation: number;
  edits: BlobEdit[];
}
