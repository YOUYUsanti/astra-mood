"""Build the inline color font from PNG strikes and monochrome outlines."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FILENAME = "AstraDaily-Fang.ttf"
FAMILY = "Astra Daily Fang"
VERSION = "4.69.1"
WHEEL_SHA256 = "20e9dfac71694d9eeae48bb53c877bdf43b914794d69a769940728a1929cc835"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def pack(pattern, *values):
    return struct.pack(">" + pattern, *values)


def outline(rows):
    from fontTools.pens.ttGlyphPen import TTGlyphPen

    pen = TTGlyphPen(None)
    for y, row in enumerate(rows):
        require(re.fullmatch(r"[.#]{48}", row), "Invalid monochrome row")
        # Merge adjacent filled cells into one clockwise rectangle per run.
        for run in re.finditer(r"#+", row):
            x0, x1 = 32 * run.start(), 32 * run.end()
            top = 1088 - 32 * y
            pen.moveTo((x0, top - 32))
            pen.lineTo((x0, top))
            pen.lineTo((x1, top))
            pen.lineTo((x1, top - 32))
            pen.closePath()
    return pen.glyph()


def add_bitmaps(font, images):
    """Embed one 60-ppem bitmap strike. Each image is a format 17 PNG."""
    from fontTools.ttLib.tables.DefaultTable import DefaultTable

    data = bytearray(pack("HH", 3, 0))
    offsets = [0]
    for image in images:
        require(image[:8] == b"\x89PNG\r\n\x1a\n" and image[12:16] == b"IHDR"
                and image[16:24] == pack("II", 96, 96), "Expected a 96 x 96 PNG")
        data.extend(pack("BBbbBI", 96, 96, 0, 68, 96, len(image)) + image)
        offsets.append(len(data) - 4)

    # The index covers glyphs 1 through N. Glyph 0 is the empty .notdef.
    n = len(images)
    index = (pack("HHI", 1, n, 8) + pack("HHI", 1, 17, 4)
             + pack(f"{n + 1}I", *offsets))
    metrics = pack("bbBbbbbbbbbb", 68, -28, 96, 1, 0, 0, 0, 0, 68, -28, 0, 0)
    location = (pack("HHI", 3, 0, 1) + pack("IIII", 56, len(index), 1, 0)
                + metrics * 2 + pack("HHBBBb", 1, n, 60, 60, 32, 1) + index)
    for tag, payload in (("CBLC", location), ("CBDT", bytes(data))):
        font[tag] = DefaultTable(tag)
        font[tag].data = payload


def build(target):
    from fontTools.fontBuilder import FontBuilder
    from fontTools.ttLib import TTFont

    entries = json.loads((HERE / "glyphs.json").read_text(encoding="utf-8"))
    cmap = {}
    glyphs = {".notdef": outline([])}
    images = []
    for entry in entries:
        key = entry["id"]
        require(re.fullmatch(r"[a-z0-9-]+", key), "Invalid glyph file name")
        require(len(entry["outline"]) == 48, f"Expected 48 rows in {key}")
        codepoint = ord(entry["emoji"])
        name = f"u{codepoint:X}"
        require(codepoint not in cmap, f"Duplicate code point in {key}")
        cmap[codepoint] = name
        glyphs[name] = outline(entry["outline"])
        images.append((HERE / "png" / (key + ".png")).read_bytes())
    require(len(cmap) == len(set(images)) == 13, "Expected 13 distinct glyphs")

    builder = FontBuilder(960, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(cmap, uvs=[(c, 0xFE0F, n) for c, n in cmap.items()])
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({
        name: (960 if name == ".notdef" else 1536, getattr(g, "xMin", 0))
        for name, g in glyphs.items()
    })
    builder.setupHorizontalHeader(ascent=800, descent=-160, lineGap=0)
    builder.setupNameTable({
        "familyName": FAMILY,
        "styleName": "Regular",
        "fullName": FAMILY + " Regular",
        "psName": "AstraDailyFang-Regular",
        "uniqueFontIdentifier": "AstraDailyFang-1.000",
        "version": "Version 1.000",
        "description": "Astra. Thirteen white dragon emotes for inline chat.",
    })
    builder.setupOS2(sTypoAscender=800, sTypoDescender=-160, sTypoLineGap=0,
                     usWinAscent=800, usWinDescent=160, fsType=0,
                     usWeightClass=400, fsSelection=0x40)
    builder.setupPost()
    builder.setupMaxp()
    font = builder.font
    add_bitmaps(font, images)
    # Keep the release timestamp in OpenType's epoch for reproducible output.
    font["head"].created = font["head"].modified = 3881174400
    font.recalcTimestamp = False
    target.parent.mkdir(parents=True, exist_ok=True)
    font.save(target)

    with TTFont(target, checkChecksums=2) as check:
        for tag in check.keys()[1:]:
            check[tag]
        require(check.getBestCmap() == cmap, "Code point mapping mismatch")
        require(check["name"].getDebugName(1) == FAMILY, "Family name mismatch")
        uvs = next(t for t in check["cmap"].tables if t.format == 14)
        variants = dict(uvs.uvsDict[0xFE0F])
        require(variants.keys() == cmap.keys(), "Missing emoji selectors")
        for (c, name), png in zip(cmap.items(), images):
            require(variants[c] in (None, name), f"Selector mismatch for {name}")
            require(check["CBDT"].strikeData[0][name].imageData == png, name)
            require(check["hmtx"][name][0] == 1536, f"Wrong advance for {name}")
            require(check["glyf"][name].numberOfContours > 0, f"Empty {name}")
    print("Verified 13 PNGs, monochrome outlines, advances, and Unicode mappings")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wheel", type=Path, help="Local fonttools 4.69.1 pure Python wheel")
    parser.add_argument("--verify", action="store_true", help="Compare with the bundled font")
    args = parser.parse_args()
    if args.wheel:
        require(hashlib.sha256(args.wheel.read_bytes()).hexdigest() == WHEEL_SHA256,
                "Expected the fonttools 4.69.1 py3-none-any wheel")
        sys.path.insert(0, str(args.wheel.resolve()))
    import fontTools

    require(fontTools.__version__ == VERSION, "Requires fonttools==" + VERSION)
    target = ROOT / "dist" / FILENAME
    build(target)
    data = target.read_bytes()
    print(hashlib.sha256(data).hexdigest(), target.relative_to(ROOT))
    if args.verify:
        require(data == (ROOT / "assets" / FILENAME).read_bytes(), "Font differs from release")
        print("Byte-for-byte match with assets/" + FILENAME)


if __name__ == "__main__":
    main()
