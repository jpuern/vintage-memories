type ImportErrorCode =
  | "empty"
  | "size"
  | "resolution"
  | "unsupported"
  | "animated"
  | "invalid"
  | "decode";

export class PhotoImportError extends Error {
  readonly code: ImportErrorCode;

  constructor(code: ImportErrorCode) {
    super(code);
    this.name = "PhotoImportError";
    this.code = code;
  }
}

export function requireImage(condition: unknown): asserts condition {
  if (!condition) {
    throw new PhotoImportError("invalid");
  }
}
