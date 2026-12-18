import { vintageFinalCandidate } from "./calibration.ts";
import type { Preset } from "./effects.ts";

export const vintageClassic: Preset = {
  ...vintageFinalCandidate,
  id: "vintage-classic",
  name: "Vintage Classic",
  version: 2,
  description:
    "Impressão âmbar com papel envelhecido, grão analógico e desgaste no perímetro.",
};
