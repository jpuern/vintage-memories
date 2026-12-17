"""Prepare local authoring masters. Optional developer tool, requires Pillow."""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms, ImageOps, ImageStat, ImageChops

# Dimensions and atlas layout for the proposed definitive resources.
LAYOUTS = {
    "paper": ((2048, 2048), (1, 1)),
    "edges": ((2048, 512), (1, 4)),
    "corners": ((1024, 1024), (2, 2)),
    "creases": ((1024, 512), (2, 2)),
    "dust": ((512, 512), (1, 1)),
}


def load(path):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGBA")
        profile = source.info.get("icc_profile")
        if profile:
            rgb = ImageCms.profileToProfile(
                image.convert("RGB"),
                ImageCms.ImageCmsProfile(BytesIO(profile)),
                ImageCms.createProfile("sRGB"),
                outputMode="RGB",
            )
            rgb.putalpha(image.getchannel("A"))
            image = rgb
        return image


def feathered_repeat(image):
    for axis, extent in enumerate(image.size):
        margin = extent * 0.075
        ramp = Image.new("L", (extent, 1))
        ramp.putdata([
            round(255 * (t * t * (3 - 2 * t)))
            for i in range(extent)
            for t in [max(0, 1 - min(i, extent - i - 1) / margin)]
        ])
        if axis == 1:
            ramp = ramp.transpose(Image.Transpose.TRANSPOSE)
        mask = ramp.resize(image.size, Image.Resampling.NEAREST)
        offset = (extent // 2, 0) if axis == 0 else (0, extent // 2)
        image = Image.composite(ImageChops.offset(image, *offset), image, mask)
    return image


def prepare_paper(image, size):
    gray = ImageOps.fit(image.convert("L"), size, method=Image.Resampling.LANCZOS)
    mean = ImageStat.Stat(gray).mean[0]
    return feathered_repeat(gray.point([max(0, min(255, round(128 + (i - mean) * 0.82))) for i in range(256)]))


def coverage(image, channel):
    if channel == "alpha":
        alpha = image.getchannel("A")
        if alpha.getextrema() == (255, 255):
            raise ValueError("A fonte é opaca. Informe --coverage light ou dark para gerar cobertura da luminância.")
        return alpha
    gray = image.convert("L")
    return ImageOps.invert(gray) if channel == "dark" else gray


def prepare_atlas(images, size, cells, channel, kind):
    cols, rows = cells
    tile = (size[0] // cols, size[1] // rows)
    atlas = Image.new("L", size)
    for i, source in enumerate(images):
        if len(images) == 1:
            if abs(source.width * size[1] - source.height * size[0]) > max(source.width, source.height):
                raise ValueError("O atlas montado precisa manter a proporção especificada.")
            return coverage(source, channel).resize(size, Image.Resampling.LANCZOS)
        else:
            anchor = (0.5, 0) if kind == "edges" else (0, 0)
            fragment = ImageOps.pad(
                coverage(source, channel), tile, method=Image.Resampling.LANCZOS,
                color=0, centering=anchor,
            )
            atlas.paste(fragment, ((i % cols) * tile[0], (i // cols) * tile[1]))
    return atlas


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=LAYOUTS)
    parser.add_argument("destination", type=Path)
    parser.add_argument("sources", type=Path, nargs="+")
    parser.add_argument("--coverage", choices=("alpha", "light", "dark"), default="alpha")
    args = parser.parse_args()
    size, cells = LAYOUTS[args.kind]
    if len(args.sources) not in {1, cells[0] * cells[1]}:
        parser.error("Forneça um atlas montado ou um arquivo por célula, por linha.")
    images = [load(path) for path in args.sources]
    output = BytesIO()
    if args.kind == "paper":
        if args.destination.suffix.lower() != ".webp":
            parser.error("O papel deve ter extensão .webp.")
        result = prepare_paper(images[0], size).convert("RGB")
        result.save(output, format="WEBP", lossless=True, method=6)
    else:
        if args.destination.suffix.lower() != ".png":
            parser.error("As máscaras devem ter extensão .png.")
        alpha = prepare_atlas(images, size, cells, args.coverage, args.kind)
        if alpha.getextrema()[0] == alpha.getextrema()[1]:
            parser.error("A máscara final precisa conter variação de cobertura.")
        result = Image.new("RGBA", size, (255, 255, 255, 0))
        result.putalpha(alpha)
        result.save(output, format="PNG", optimize=True)
    output.seek(0)
    with Image.open(output) as encoded:
        if encoded.size != size or encoded.mode != result.mode:
            raise ValueError("Dimensões ou canais inválidos depois de codificar.")
        encoded.verify()
    data = output.getvalue()
    args.destination.parent.mkdir(parents=True, exist_ok=True)
    args.destination.write_bytes(data)
    print(f"{args.kind}: {size[0]} × {size[1]}, {result.mode}, {len(data)} bytes")


if __name__ == "__main__":
    main()
