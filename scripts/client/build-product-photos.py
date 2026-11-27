"""
Build each product's photo gallery as WebP files named <slug>-<n>.webp in
data/photos/products, ready for:

    npm run catalog:import:mysql -- --csv data/catalog/little-cherries-catalog.csv \
        --images data/photos/products --specs fabric,includes,colour,age

Gallery order per product (at most MAX_PHOTOS):
  1. the styled flat lay(s) and model portrait from the client's Drive folder
     "product images" (data/catalog/photo-map.json),
  2. up to two outdoor lifestyle shots (OUTDOOR below, Drive folder "Outdoor"),
  3. the studio shoot angles (data/catalog/studio-map.json, Drive folders 01-04).
A source folder that is missing or incomplete just contributes nothing, so the
script can be re-run as more of the shoot arrives.

Usage:
  python -I scripts/client/build-product-photos.py <styled dir> <outdoor dir> <studio dir>
"""
import json
import os
import sys

from PIL import Image, ImageOps

MAX_PHOTOS = 8
MAX_STUDIO = 4
WIDTH = 1200
OUT = "data/photos/products"

# Outdoor shoot frames per product, picked by eye from the contact sheet.
OUTDOOR = {
    "chillin-out-cargo-set": ["026A7865", "026A7871"],
    "little-legends-co-ord-set": ["026A7883", "026A7882"],
    "cool-croc-cargo-set": ["026A7906"],
    "sahara-sunsets-co-ord-set": ["026A7937", "026A7933"],
    "bunny-blossom-co-ord-set": ["026A7970", "026A8049"],
    "rocket-rush-cargo-set": ["026A8128", "026A8123"],
    "tropical-bliss-co-ord-set": ["026A8157", "026A8149"],
    "dino-paradise-cargo-set": ["026A8182", "026A8177"],
    "apricot-dots-dress": ["026A8209", "026A8204"],
}


def find(directory, stem):
    """A file in `directory` whose name is `stem` or starts with it (camera ids)."""
    if not directory or not os.path.isdir(directory):
        return None
    for name in sorted(os.listdir(directory)):
        if name == stem or os.path.splitext(name)[0] == stem or name.startswith(stem):
            return os.path.join(directory, name)
    return None


def convert(source, target):
    image = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    if image.width > WIDTH:
        image = image.resize((WIDTH, round(image.height * WIDTH / image.width)), Image.LANCZOS)
    image.save(target, "WEBP", quality=80, method=6)


def main():
    styled_dir, outdoor_dir, studio_dir = (sys.argv[1:4] + [None, None, None])[:3]
    styled = json.load(open("data/catalog/photo-map.json", encoding="utf-8"))
    studio = json.load(open("data/catalog/studio-map.json", encoding="utf-8"))
    styled.pop("_note", None)
    studio.pop("_note", None)
    os.makedirs(OUT, exist_ok=True)

    report = {}
    for slug in sorted(set(styled) | set(studio)):
        sources = [find(styled_dir, name) for name in styled.get(slug, [])]
        sources += [find(outdoor_dir, stem) for stem in OUTDOOR.get(slug, [])]
        sources += [find(studio_dir, stem) for stem in studio.get(slug, [])][:MAX_STUDIO]
        sources = [s for s in sources if s][:MAX_PHOTOS]
        if not sources:
            continue
        for name in os.listdir(OUT):
            if name.startswith(f"{slug}-") and name[len(slug) + 1 :].split(".")[0].isdigit():
                os.remove(os.path.join(OUT, name))
        for n, source in enumerate(sources, 1):
            convert(source, os.path.join(OUT, f"{slug}-{n}.webp"))
        report[slug] = len(sources)

    print(f"{len(report)} products, {sum(report.values())} photos")
    for slug, count in report.items():
        print(f"  {count}  {slug}")


if __name__ == "__main__":
    main()
