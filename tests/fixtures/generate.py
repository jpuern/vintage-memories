"""Generate small synthetic decoder fixtures. Requires Pillow 12; tests use the committed files."""

from pathlib import Path
import struct
import zlib

from PIL import Image, ImageDraw

DIRECTORY = Path(__file__).resolve().parent
COLORS = ("#dd3333", "#24b34b", "#345cdd", "#e6c332")


def quadrants(width, height, transparent=False):
    image = Image.new("RGBA" if transparent else "RGB", (width, height))
    draw = ImageDraw.Draw(image)
    mid_x, mid_y = width // 2, height // 2
    draw.rectangle((0, 0, mid_x - 1, mid_y - 1), fill=COLORS[0])
    draw.rectangle((mid_x, 0, width - 1, mid_y - 1), fill=COLORS[1])
    draw.rectangle((0, mid_y, mid_x - 1, height - 1), fill=COLORS[2])
    draw.rectangle(
        (mid_x, mid_y, width - 1, height - 1),
        fill=(0, 0, 0, 0) if transparent else COLORS[3],
    )
    return image


def exif(orientation):
    metadata = Image.Exif()
    metadata[274] = orientation
    return metadata


def png_chunk(kind, data):
    return (
        struct.pack(">I", len(data))
        + kind
        + data
        + struct.pack(">I", zlib.crc32(kind + data))
    )


def main():
    landscape = quadrants(96, 64)
    portrait = quadrants(48, 72, transparent=True)
    square = quadrants(64, 64)

    for orientation in range(1, 9):
        landscape.save(
            DIRECTORY / f"orientation-{orientation}.jpg",
            quality=95,
            subsampling=0,
            exif=exif(orientation),
        )

    gps = exif(6)
    gps[34853] = {
        0: b"\x02\x03\x00\x00",
        1: "N",
        2: (0.0, 0.0, 0.0),
        3: "E",
        4: (0.0, 0.0, 0.0),
    }
    landscape.save(DIRECTORY / "gps-oriented.jpg", quality=95, subsampling=0, exif=gps)

    landscape.save(DIRECTORY / "progressive.jpg", quality=90, progressive=True)
    portrait.save(DIRECTORY / "portrait-alpha.png")
    landscape.save(DIRECTORY / "oriented.png", exif=exif(6))
    square.save(DIRECTORY / "square.webp", lossless=True)
    square.save(DIRECTORY / "lossy.webp", quality=85)
    landscape.save(DIRECTORY / "oriented.webp", lossless=True, exif=exif(7))

    for extension in ("png", "webp"):
        landscape.save(
            DIRECTORY / f"animated.{extension}",
            save_all=True,
            append_images=[Image.new("RGB", landscape.size, "#3e2058")],
            duration=90,
            loop=0,
        )

    header = struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    signature = b"\x89PNG\r\n\x1a\n"
    (DIRECTORY / "invalid-deflate.png").write_bytes(
        signature
        + png_chunk(b"IHDR", header)
        + png_chunk(b"IDAT", b"invalid deflate")
        + png_chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    main()
