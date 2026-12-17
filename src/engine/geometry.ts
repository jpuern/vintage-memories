interface ImageSize {
  width: number;
  height: number;
}

export function fitWithinMaxEdge(size: ImageSize, maxEdge: number): ImageSize {
  if (
    ![size.width, size.height, maxEdge].every(
      (value) => Number.isSafeInteger(value) && value > 0,
    )
  ) {
    throw new RangeError("As dimensões devem ser inteiros positivos.");
  }

  const scale = Math.min(1, maxEdge / Math.max(size.width, size.height));
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}
