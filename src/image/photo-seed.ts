const sampleBytes = 16 * 1024;

export async function seedPhoto(
  file: Blob,
  signal: AbortSignal,
): Promise<number> {
  let seed = 0x811c9dc5 ^ file.size;
  const size = Math.min(sampleBytes, Math.ceil(file.size / 3));
  const tail = file.size - size;

  for (const offset of [0, Math.floor(tail / 2), tail]) {
    signal.throwIfAborted();
    const bytes = new Uint8Array(
      await file.slice(offset, offset + size).arrayBuffer(),
    );
    for (const value of bytes) {
      seed = Math.imul(seed ^ value, 0x01000193);
    }
  }

  signal.throwIfAborted();
  return seed >>> 0;
}
