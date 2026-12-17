export type ExportFormat = "image/jpeg" | "image/png";

export const jpegQuality = 0.95;
export const jpegBackground = "#ffffff";

export function exportFilename(filename: string, format: ExportFormat): string {
  const base = filename
    .normalize("NFC")
    .replace(/\.[^.]+$/, "")
    .replace(/[<>:"/\\|?*\u007f]/g, "-")
    .replace(/\p{Control}/gu, "")
    .trim()
    .replace(/^[.\s]+|[.\s]+$/g, "");
  const stem = Array.from(base).slice(0, 120).join("").trimEnd();
  return `${stem || "foto"}-vintage.${format === "image/png" ? "png" : "jpg"}`;
}
