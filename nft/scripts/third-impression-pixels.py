"""Inkscape + Pillow. Confirm that the two disputed objects are fully visible in the exported scene."""
import argparse
import json
from pathlib import Path
import subprocess
from PIL import Image, ImageChops, ImageDraw, ImageFont


def raster(directory, name):
    png = directory / (Path(name).stem + ".png")
    subprocess.run(["inkscape", "-w", "480", "-o", str(png), str(directory / name)],
                   check=True, capture_output=True)
    with Image.open(png) as image:
        return image.convert("RGB")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("gallery", type=Path)
    directory = parser.parse_args().gallery.resolve()
    proof = json.loads((directory / "evidence.json").read_text())
    for region in proof["regions"]:
        x, y, width, height = region["rect"]
        # The press has a 240-unit page. Compare all pixels inside each mark and two units around it.
        box = tuple(2 * n for n in [x - 2, y - 2, x + width + 2, y + height + 2])
        full = raster(directory, region["full"]).crop(box)
        isolated = raster(directory, region["isolated"]).crop(box)
        assert not ImageChops.difference(full, isolated).getbbox(), region["full"]
        pigment = Image.new("RGB", full.size, isolated.getpixel((0, 0)))
        assert ImageChops.difference(full, pigment).getbbox(), region["isolated"] + " was blank"
        print(region["isolated"], f"{full.width}×{full.height} pixels equal its unobstructed impression")
    rows = sorted({(row["edition"], row["role"]) for row in proof["prints"]}, key=lambda pair: pair[0])
    thumb = 216
    sheet = Image.new("RGB", (2 * thumb + 48, (thumb + 32) * len(rows) + 35), "#f6f4ed")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("DejaVuSans.ttf", 15)
    draw.text((12, 8), "Archived game v2", font=font, fill="#292821")
    draw.text((thumb + 30, 8), "Same inputs · game v3", font=font, fill="#292821")
    for index, (edition, role) in enumerate(rows):
        top = 34 + index * (thumb + 32)
        for column, version in enumerate(["v2", "v3"]):
            img = raster(directory, f"{version}-{role}.svg").resize((thumb, thumb), Image.Resampling.LANCZOS)
            sheet.paste(img, (12 + column * (thumb + 18), top))
        draw.text((12, top + thumb + 2), f"#{edition:04d}  {role.title()}", font=font, fill="#292821")
    sheet.save(directory / "before-after.png")


if __name__ == "__main__":
    main()
