"""Generate original synthetic technical fixtures. Requires Pillow only for regeneration."""

from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / "public" / "hybrid" / "vintage-hybrid-fixture-v1"
RNG = Random(714042)


def tile(width, height, spread):
    samples = Image.new("L", (width, height))
    samples.putdata([max(0, min(255, round(RNG.gauss(128, spread)))) for _ in range(width * height)])
    padded = Image.new("L", (width * 3, height * 3))
    for y in range(3):
        for x in range(3):
            padded.paste(samples, (x * width, y * height))
    large = padded.resize((3072, 3072), Image.Resampling.BICUBIC)
    return large.crop((1024, 1024, 2048, 2048))


def save_mask(mask, name):
    rgba = Image.new("RGBA", mask.size, (255, 255, 255, 0))
    rgba.putalpha(mask)
    rgba.save(ROOT / "masks" / name, optimize=True)


def make_paper():
    broad = tile(35, 35, 12)
    fibers = tile(392, 147, 36)
    fine = tile(700, 700, 29)
    paper = Image.blend(Image.blend(broad, fibers, .62), fine, .30)
    paper.convert("RGB").save(ROOT / "paper" / "fixture-neutral.webp", lossless=True, method=6)


def make_edges():
    edges = Image.new("L", (1024, 256))
    draw = ImageDraw.Draw(edges)
    for row in range(4):
        origin = row * 64
        for _ in range(26):
            x = RNG.randint(15, 991)
            width = RNG.randint(3, 55)
            depth = RNG.randint(2, RNG.randint(6, 34))
            draw.polygon([(x, origin), (x + width // 5, origin + depth), (x + width // 2, origin + depth // 3),
                          (min(1008, x + width), origin + 1)], fill=RNG.randint(22, 225))
        for _ in range(95):
            x = RNG.randint(10, 1012)
            y = RNG.randint(2, 20)
            draw.point((x, origin + y), fill=RNG.randint(30, 185))
    save_mask(edges, "fixture-edges.png")


def make_corners():
    corners = Image.new("L", (512, 512))
    for i, reach in enumerate([88, 39, 67, 111]):
        piece = Image.new("L", (256, 256))
        draw = ImageDraw.Draw(piece)
        draw.polygon([(0, 0), (reach, 0), (reach // 2, reach // 6), (reach // 5, reach // 2),
                      (0, reach)], fill=RNG.randint(145, 230))
        for k in range(8):
            x = RNG.randint(4, reach)
            y = RNG.randint(1, reach)
            draw.line([(x, 0), (x - k, y // 2), (x + k * 2, y + k)], fill=RNG.randint(40, 138), width=RNG.choice([1, 2, 3]))
        corners.paste(piece, (i % 2 * 256, i // 2 * 256))
    save_mask(corners, "fixture-corners.png")


def make_creases():
    creases = Image.new("L", (512, 256))
    for row, control in enumerate([[(0, 116), (61, 85), (124, 45), (221, 4)],
                                    [(0, 72), (67, 58), (132, 26), (195, 3)]]):
        for side in range(2):
            piece = Image.new("L", (256, 128))
            draw = ImageDraw.Draw(piece)
            points = [(x, y + (1 if side else 4)) for x, y in control]
            draw.line(points, fill=210 if side else 165, width=2 if side else 5)
            draw.line([points[1], (points[1][0] + 23, points[1][1] + 8)], fill=95, width=1)
            creases.paste(piece.filter(ImageFilter.GaussianBlur(.45)), (side * 256, row * 128))
    save_mask(creases, "fixture-creases.png")


def make_dust():
    dust = Image.new("L", (256, 256))
    draw = ImageDraw.Draw(dust)
    for _ in range(36):
        x, y = RNG.randint(3, 249), RNG.randint(3, 249)
        radius = RNG.choice([1, 1, 2])
        draw.ellipse((x, y, x + radius, y + radius), fill=RNG.randint(40, 200))
    save_mask(dust, "fixture-dust.png")


if __name__ == "__main__":
    for subdirectory in ("paper", "masks"):
        (ROOT / subdirectory).mkdir(exist_ok=True, parents=True)
    make_paper()
    make_edges()
    make_corners()
    make_creases()
    make_dust()
