"""Prepare the five authoring PNGs with Pillow and NumPy (development only)."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

LANCZOS = Image.Resampling.LANCZOS


def byte_image(values):
    return Image.fromarray(np.rint(np.clip(values, 0, 255)).astype(np.uint8))


def alpha_image(values, floor, scale):
    return byte_image(np.maximum(0, values - floor) * scale)


def save_mask(alpha, path):
    result = Image.new("RGBA", alpha.size, (255, 255, 255, 255))
    result.putalpha(alpha)
    result.save(path, optimize=True)


def overlap_periodic(values, margin):
    # Blend a translated interior through the wrap. The same translated
    # sequence continues on both sides of the tile boundary.
    for axis in (0, 1):
        length = values.shape[axis]
        position = np.arange(length)
        distance = np.minimum(position + 0.5, length - position - 0.5)
        weight = np.clip(distance / margin, 0, 1)
        weight = (weight * weight * (3 - 2 * weight)).reshape(
            (-1, 1) if axis == 0 else (1, -1)
        )
        values = values * weight + np.roll(values, length // 2, axis) * (1 - weight)
    return values


def prepare_paper(source, path):
    paper = source.convert("L")
    fine = np.asarray(paper.filter(ImageFilter.GaussianBlur(0.55)), dtype=float)
    broad = np.asarray(paper.filter(ImageFilter.GaussianBlur(32)), dtype=float)
    relief = overlap_periodic(fine - broad, 96)
    relief = np.clip(relief - np.median(relief), -19, 19)
    enlarged = byte_image(128 + relief * 1.12).resize((2048, 2048), LANCZOS)
    values = np.array(enlarged, dtype=float)
    # Match the boundary samples after quantization and resampling, with
    # corrections fading into the next few pixels on each side.
    for axis in (0, 1):
        rows = np.moveaxis(values, axis, 0)
        delta = (rows[-1] - rows[0]) / 2
        for offset in range(12):
            correction = delta * (1 - offset / 12) ** 2
            rows[offset] += correction
            rows[-1 - offset] -= correction
    byte_image(values).save(path, lossless=True, method=6)


def prepare_edges(source, path):
    atlas = Image.new("L", (2048, 512))
    for row, top in enumerate((54, 229, 404, 579)):
        crop = source.crop((28, top, 2144, top + 66))
        strip = crop.resize((2048, 64), LANCZOS)
        values = np.asarray(strip, dtype=float)
        depth = np.arange(64)[:, None]
        # Suppress the bright ruled lip without erasing chips beneath it.
        lip = 0.32 + 0.53 * np.clip((depth - 4) / 12, 0, 1)
        length = np.minimum(np.arange(2048), np.arange(2047, -1, -1))
        taper = np.sin(np.clip(length / 43, 0, 1) * np.pi / 2) ** 2
        alpha = alpha_image((values - 13).clip(0) * lip * taper, 0, 1)
        atlas.paste(alpha, (0, 128 * row))
    save_mask(atlas, path)


def prepare_corners(source, path):
    atlas = Image.new("L", (1024, 1024))
    for index, extent in enumerate((302, 249, 318, 274)):
        x, y = (index % 2) * 627, (index // 2) * 627
        crop = source.crop((x, y, x + 627, y + 627))
        coverage = np.asarray(crop.getchannel("A"), dtype=float)
        gray = np.asarray(crop.convert("L"), dtype=float)
        exposed = alpha_image((coverage - 15).clip(0) * (0.52 + 0.48 * gray / 255), 0, 0.79)
        bounds = exposed.point(lambda a: 255 if a > 18 else 0).getbbox()
        if not bounds:
            raise ValueError(f"Canto vazio: {index}")
        exposed = exposed.crop(bounds)
        exposed.thumbnail((extent, extent), LANCZOS)
        values = np.asarray(exposed, dtype=float)
        yy, xx = np.indices(values.shape)
        distance = np.maximum(xx / exposed.width, yy / exposed.height)
        softened = byte_image(values * np.clip((1 - distance) * 5, 0, 1))
        atlas.paste(softened, ((index % 2) * 512, (index // 2) * 512))
    save_mask(atlas, path)


def prepare_creases(source, path):
    atlas = Image.new("L", (1024, 512))
    for row in range(2):
        tile = source.crop((0, row * 443, 887, (row + 1) * 443))
        trace = alpha_image(np.asarray(tile, dtype=float), 9, 1.4)
        bounds = trace.getbbox()
        if not bounds:
            raise ValueError(f"Vinco vazio: {row}")
        trace = trace.crop(bounds)
        trace.thumbnail((462, 177), LANCZOS)
        base = Image.new("L", (512, 256))
        base.paste(trace, (2, 40))
        light = alpha_image(np.asarray(base, dtype=float), 2, 0.9)
        soft = base.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.75))
        shadow = alpha_image(np.asarray(soft, dtype=float), 3, 0.63)
        atlas.paste(shadow, (0, row * 256))
        atlas.paste(light, (512, row * 256))
    save_mask(atlas, path)


def prepare_dust(source, path):
    particles = alpha_image(np.asarray(source, dtype=float), 5, 1.9)
    particles = particles.resize((512, 512), LANCZOS)
    save_mask(alpha_image(np.asarray(particles, dtype=float), 1, 1.27), path)


def validate(path, size, mode):
    with Image.open(path) as derived:
        if derived.size != size or derived.mode != mode:
            raise ValueError(f"Dimensões ou canais incorretos: {path}")
        if any(key in derived.info for key in ("exif", "icc_profile", "xmp")):
            raise ValueError(f"Metadados inesperados: {path}")
        pixels = np.asarray(derived)
        if mode == "RGBA":
            if not np.all(pixels[:, :, :3] == 255) or not (pixels[:, :, 3] == 0).any():
                raise ValueError(f"Máscara inválida: {path}")
            alpha = pixels[:, :, 3]
            if not alpha.any() or (alpha == 255).any():
                raise ValueError(f"Cobertura fora do intervalo autoral: {path}")
            if path.name == "abrasao-bordas.png":
                for strip in np.vsplit(alpha, 4):
                    if not strip.any() or strip[:, [0, -1]].any() or strip[-1].any():
                        raise ValueError("Faixa de abrasão vazia ou com junção abrupta.")
            if path.name == "cantos-assimetricos.png":
                for half in np.vsplit(alpha, 2):
                    for cell in np.hsplit(half, 2):
                        if not cell[:330, :330].any() or cell[330:].any() or cell[:, 330:].any():
                            raise ValueError("Canto vazio ou fora da região da âncora.")
            if path.name == "vincos-rachaduras.png":
                for row in np.vsplit(alpha, 2):
                    shadow, light = np.hsplit(row, 2)
                    if not light.any() or not shadow.any() or np.any((light > 24) & (shadow == 0)):
                        raise ValueError("Luz e sombra do vinco não coincidem.")
            if path.name == "poeira-imperfeicoes.png" and np.count_nonzero(alpha) > alpha.size * 0.02:
                raise ValueError("A poeira precisa permanecer esparsa.")
        else:
            if not np.all(pixels[:, :, 0] == pixels[:, :, 1]) or not np.all(
                pixels[:, :, 1] == pixels[:, :, 2]
            ):
                raise ValueError(f"Papel não neutro: {path}")
            plane = pixels[:, :, 0]
            if np.median(plane) != 128 or not (
                np.array_equal(plane[:, 0], plane[:, -1])
                and np.array_equal(plane[0], plane[-1])
            ):
                raise ValueError("Valor neutro ou continuidade do papel incorretos.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_directory", type=Path)
    parser.add_argument("output_directory", type=Path)
    args = parser.parse_args()
    jobs = (
        ("paper/papel-neutro.webp", (1254, 1254), (2048, 2048), prepare_paper, False),
        ("masks/abrasao-bordas.png", (2172, 724), (2048, 512), prepare_edges, True),
        ("masks/cantos-assimetricos.png", (1254, 1254), (1024, 1024), prepare_corners, False),
        ("masks/vincos-rachaduras.png", (1774, 887), (1024, 512), prepare_creases, True),
        ("masks/poeira-imperfeicoes.png", (1254, 1254), (512, 512), prepare_dust, True),
    )
    for index, (filename, expected_input, expected_output, prepare, alpha) in enumerate(jobs, 1):
        sources = list(args.source_directory.glob(f"*PM-{index}.png"))
        if len(sources) != 1:
            raise ValueError(f"Esperada uma matriz PNG terminada em PM-{index}.png")
        path = args.output_directory / filename
        path.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(sources[0]) as source:
            if source.format != "PNG" or source.size != expected_input:
                raise ValueError(f"Matriz inesperada: {sources[0]}")
            prepare(source.getchannel("A") if alpha else source, path)
        validate(path, expected_output, "RGB" if index == 1 else "RGBA")
        print(f"{filename}: {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
