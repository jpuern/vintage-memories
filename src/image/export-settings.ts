import type { Preset } from "../engine/effects.ts";

export type ExportFormat = "image/jpeg" | "image/png";

export const jpegQuality = 0.95;
export const jpegBackground = "#ffffff";

export function exportFilename(
  filename: string,
  format: ExportFormat,
  preset: Pick<Preset, "id" | "exportTag">,
  intensity: number,
): string {
  const base = filename
    .normalize("NFC")
    .trim()
    .replace(
      /(?:\.(?:jpe?g|jfif|png|webp|gif|bmp|tiff?|heic|heif|avif))+$/i,
      "",
    )
    .replace(/[\p{Control}\p{Format}]/gu, "")
    .replace(/[^\p{Letter}\p{Mark}\p{Number}. _-]+/gu, "-")
    .replace(/-{2,}/g, "-")
    .trim()
    .replace(/^[.\s-]+|[.\s-]+$/g, "");
  const encoder = new TextEncoder();
  let stem = "";
  let bytes = 0;
  for (const character of base) {
    bytes += encoder.encode(character).length;
    if (bytes > 120) break;
    stem += character;
  }
  const tag = (preset.exportTag ?? preset.id)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-");
  return `${stem.trimEnd() || "foto"}-${tag}-${intensity}.${format === "image/png" ? "png" : "jpg"}`;
}
