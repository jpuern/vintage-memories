import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const destination = new URL(
  "../public/hybrid/vintage-hybrid-fixture-v1/lut/",
  import.meta.url,
);
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(lo, hi, value) {
  const t = clamp((value - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
}

// Authoring transform in encoded SDR sRGB. No image or fitted personal-photo data.
export function amberLook(r, g, b) {
  const level = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const dark = 1 - smooth(0.06, 0.57, level);
  const light = smooth(0.53, 0.98, level);
  const mid = 1 - dark - light;
  const warmth = 1 - 0.65 * smooth(0.065, 0.43, chroma);
  const saturation = 0.72 + 0.17 * smooth(0.12, 0.65, chroma);
  const toe = 0.028 * (1 - smooth(0, 0.23, level));
  const shoulder = 0.041 * smooth(0.7, 1, level);
  const depth =
    0.105 *
    (level - 0.55) *
    smooth(0.025, 0.35, level) *
    (1 - smooth(0.72, 1, level));
  const base = level + toe - shoulder + depth;
  const greenExcess = Math.max(0, g - Math.max(r, b));
  return [
    clamp(
      base +
        (r - level) * saturation +
        warmth * (0.023 * dark + 0.085 * mid + 0.037 * light),
    ),
    clamp(
      base +
        (g - level) * saturation +
        warmth * (-0.01 * dark - 0.006 * mid + 0.008 * light) -
        0.11 * greenExcess,
    ),
    clamp(
      base +
        (b - level) * saturation -
        warmth * (0.024 * dark + 0.046 * mid + 0.032 * light),
    ),
  ];
}

// Neutral print response in encoded sRGB. Stronger dye separation in the
// midtones, a brown toe and a warmer, less saturated highlight shoulder.
const neutralPrint = [
  [0, [11, 7, 5]],
  [0.12, [31, 20, 14]],
  [0.3, [76, 48, 29]],
  [0.5, [136, 85, 48]],
  [0.7, [202, 150, 99]],
  [0.85, [232, 185, 137]],
  [1, [249, 230, 197]],
];

export function referenceLook(r, g, b) {
  const level = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const retained = smooth(0.055, 0.48, chroma);
  const dye = 1 - 0.72 * retained;
  const saturation = 0.58 + 0.29 * retained;
  const high = Math.max(
    1,
    neutralPrint.findIndex(([x]) => level <= x),
  );
  const [left, start] = neutralPrint[high - 1];
  const [right, end] = neutralPrint[high];
  const fraction = (level - left) / (right - left);
  const greenExcess = Math.max(0, g - Math.max(r, b));
  return [r, g, b].map((channel, index) => {
    const neutral =
      (start[index] + (end[index] - start[index]) * fraction) / 255;
    return clamp(
      level +
        (neutral - level) * dye +
        (channel - level) * saturation -
        (index === 1 ? 0.13 * greenExcess : 0),
    );
  });
}

function encodeCube(size, transform) {
  const bytes = Buffer.alloc(6 * size ** 3);
  let offset = 0;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        for (const value of transform(
          r / (size - 1),
          g / (size - 1),
          b / (size - 1),
        )) {
          bytes.writeUInt16LE(Math.round(value * 65535), offset);
          offset += 2;
        }
      }
    }
  }
  return bytes;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await mkdir(destination, { recursive: true });
  for (const size of [17, 33]) {
    await writeFile(
      new URL(`amber-${size}.rgb16le`, destination),
      encodeCube(size, amberLook),
    );
  }
  const authored = new URL(
    "../../vintage-hybrid-authored-v1/lut/",
    destination,
  );
  await mkdir(authored, { recursive: true });
  await writeFile(
    new URL("reference-33.rgb16le", authored),
    encodeCube(33, referenceLook),
  );
}
