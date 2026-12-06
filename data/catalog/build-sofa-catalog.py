"""Rarevo's sofa catalogue, from the "Rarevo Premium Furniture" PDF (Dec 2026).

Writes:
  data/catalog/rarevo-sofa-catalog.csv      one row per product, for review/editing
  db/migrations/007_rarevo_sofa_catalog.sql  hides the sample catalogue, adds these
  public/catalog/sofas/<slug>-<n>.webp       product photos (only with --images DIR)

The PDF gives model codes, photos and the material / frame / seating lines.
It gives no prices or dimensions: the prices below are STARTING PLACEHOLDERS
set by product type, to be replaced with the showroom's real prices in
Admin > Offers & Prices. No dimensions are stated, so none are invented.

Run: python3 data/catalog/build-sofa-catalog.py [--images <dir of p-NNN.webp>]
"""
import csv
import json
import shutil
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NS = uuid.UUID("6f1c2b7e-9a51-4d3c-8f6e-52a7b0c4d901")  # stable ids across rebuilds
NOW = "2026-12-06 06:00:00.000"

FABRIC = "High-quality fabric"
FRAME = "Wood & plywood"
SEATING = "High-density super-soft foam & pocket springs"
CARE = "Vacuum gently with a soft brush. Blot spills at once; keep out of strong direct sunlight."

CATEGORIES = {
    "corner": ("Corner Sofas", "corner-sofas", 1,
               "L-shaped corner sofas from Rarevo: generous seating on wood and plywood frames with high-density foam and pocket springs."),
    "sets": ("Sofa Sets", "sofa-sets", 2,
             "Sofa sets from Rarevo: 3+1+1, 3+2 and 2+2 arrangements to furnish the whole living room."),
    "recliners": ("Recliners", "recliners", 3,
                  "Recliners from Rarevo: single recliners and recliner sofa sets for deep, easy comfort."),
    "chairs": ("Accent Chairs", "accent-chairs", 4,
               "Accent, wing and lounge chairs from Rarevo, in rich high-quality fabrics."),
    "signature": ("Signature Pieces", "signature-pieces", 5,
                  "Curved sofas, a loveseat, a sofa cum bed and a wooden swing: Rarevo's statement pieces."),
}

# (poster pages, model code, colour, category, type label, placeholder price, notes)
# Pages are the PDF's page images (p-003 = page 4). Specs default to the
# fabric / wood & plywood / foam & pocket spring lines every poster carries.
P = [
    ([3], "RR791", "Charcoal", "corner", "Corner Sofa", 151000, {}),
    ([4], "RR798", "Forest Green", "corner", "Corner Sofa", 159000, {}),
    ([5], "RR768", "Sky Blue", "signature", "Curved Sofa", 118000, {}),
    ([6], "RR776", "Chocolate Brown", "corner", "Corner Recliner Sofa", 215000, {"recliner": True}),
    ([7], "RR782-Single-R", "Teal", "recliners", "Single Recliner", 52000, {"recliner": True}),
    ([8], "RR790", "Mustard", "corner", "Corner Sofa", 135000, {}),
    ([9], "RR769", "Ochre", "corner", "Corner Sofa with Console", 167000, {}),
    ([10], "RR799", "Sunflower Yellow", "recliners", "Single Recliner", 61000, {"recliner": True}),
    ([11], "RR774", "Lime Green", "recliners", "Two-Seater Recliner with Console", 92000, {"recliner": True}),
    ([12], "RR065", "Ivory & Tan", "chairs", "Wing Chair", 30000, {"fabric_only": True}),
    ([13], "RR812-CORNER", "Beige", "corner", "Corner Sofa", 171000, {}),
    ([14], "RR780", "Beige", "recliners", "Recliner Sofa Set", 235000, {"recliner": True}),
    ([15], "RR831", "Powder Blue", "sets", "Sofa Set (2+2)", 124000, {}),
    ([16], "RR804", "Ivory Boucle", "sets", "Sofa Set (3+1+1)", 145000, {}),
    ([17], "RR797", "Mocha Brown", "corner", "Corner Sofa", 151000, {}),
    ([18], "RR830", "Caramel", "corner", "Corner Sofa", 155000, {}),
    ([19], "RR842", "Cream", "corner", "Corner Sofa", 171000, {}),
    ([20], "RR646-Cup", "Dove Grey", "recliners", "Recliner Sofa Set with Cup Holders", 245000, {"recliner": True}),
    ([21], "RR709", "Forest Green", "corner", "Corner Sofa", 167000, {}),
    ([22], "RR849", "Cream & Espresso", "corner", "Corner Sofa with Console", 187000, {}),
    ([23], "RR709", "Slate Grey", "corner", "Corner Sofa", 167000, {}),
    ([24], "RR835", "Bottle Green", "corner", "Corner Sofa", 155000, {}),
    ([25], "RR799", "Charcoal", "recliners", "Single Recliner", 61000, {"recliner": True}),
    ([26], "RR820-3D+1+1", "Espresso", "recliners", "Recliner Sofa Set (3+1+1)", 235000, {"recliner": True}),
    ([27], "RR802", "Ivory & Teal", "chairs", "Swivel Lounge Chair", 46000, {}),
    ([28], "RR816-CORNER", "Ivory", "corner", "Corner Sofa with Console", 163000, {}),
    ([29], "RR807", "Cream", "sets", "Sofa Set (3+2)", 124000, {}),
    ([30], "RR792", "Coffee Brown", "sets", "Sofa Set (3+2)", 118000, {}),
    ([31], "RR859-3+1+1", "Beige", "sets", "Wooden Frame Sofa Set (3+1+1)", 112000, {}),
    ([32], "RR798", "Slate Grey", "corner", "Corner Sofa", 159000, {}),
    ([33], "RR660", "Tan Brown", "signature", "Sofa Cum Bed", 68000, {"sofa_bed": True}),
    ([34], "RR825", "Taupe", "corner", "Corner Sofa", 155000, {}),
    ([35], "RR690", "Cocoa Brown", "recliners", "Single Recliner", 52000, {"recliner": True, "mechanism": True, "pocketed": True}),
    ([36], "RR810-3D+1+1", "Sand", "recliners", "Recliner Sofa Set (3+1+1)", 235000, {"recliner": True}),
    ([37], "RR780", "Greige", "corner", "Corner Recliner Sofa", 215000, {"recliner": True, "high_density": True}),
    ([38], "RR850", "Teal", "corner", "Corner Sofa", 155000, {}),
    ([39], "RR788", "Sand Beige", "corner", "Corner Sofa", 179000, {}),
    ([40], "RR811-3+1+1", "Dove Grey", "sets", "Carved Wood Sofa Set (3+1+1)", 146000, {}),
    ([41], "RR756", "Ivory", "signature", "Curved Sofa", 126000, {}),
    ([42], "RR788", "Emerald Green", "corner", "Corner Sofa", 179000, {}),
    ([43], "RR705", "Beige", "sets", "Sofa Set (3+1+1)", 132000, {}),
    ([44], "RR790", "Taupe", "corner", "Corner Sofa", 135000, {}),
    ([45], "RR718", "Mauve", "recliners", "Single Recliner", 55000, {"recliner": True, "mechanism": True, "pocketed": True}),
    ([46], "RR777", "Mint", "sets", "Sofa Set (3+2)", 118000, {}),
    ([47], "RR061", "Mustard", "chairs", "Shell Accent Chair", 30000, {"fabric_only": True}),
    ([48], "RR799", "Rose Pink", "recliners", "Single Recliner", 61000, {"recliner": True}),
    ([49], "RR808", "Cream", "sets", "Sofa Set (3+1+1)", 132000, {}),
    ([50], "RR705-3+2", "Beige", "sets", "Sofa Set (3+2)", 130000, {}),
    ([51], "RR809", "Khaki", "corner", "Corner Sofa", 171000, {}),
    ([52], "RR847-3+1+1", "Gold & Walnut", "sets", "Sofa Set (3+1+1)", 153000, {}),
    ([53], "RR851-3+1+1", "Cream & Walnut", "sets", "Wooden Frame Sofa Set (3+1+1)", 112000, {}),
    ([54], "RR801", "Mint", "chairs", "Accent Armchair", 34000, {}),
    ([55], "RR708-3D+1+1", "Brown", "recliners", "Recliner Sofa Set (3+1+1)", 235000, {"recliner": True}),
    ([56], "RR792", "Cream", "sets", "Sofa Set (3+2)", 118000, {}),
    ([57], "RR64", "Burnt Orange", "signature", "Curved Loveseat", 62000, {"fabric_only": True}),
    ([58], "RR101", "Walnut & Cane", "signature", "Wooden Swing", 54000, {}),
    ([59], "RR705", "Taupe", "corner", "Corner Sofa", 135000, {}),
    ([60], "RR708", "Brown", "corner", "Corner Sofa", 167000, {}),
    ([61], "RR711", "Beige", "corner", "Corner Recliner Sofa", 225000, {"recliner": True}),
    ([62], "RR739", "Dove Grey", "corner", "Corner Sofa", 159000, {}),
    ([63], "RR749", "Cream", "corner", "Corner Sofa with Cane Panels", 167000, {}),
    ([64], "RR755", "Sage", "sets", "Sofa Set (3+1+1)", 139000, {}),
    ([65], "RR764", "Tan", "corner", "Corner Sofa with Console", 159000, {}),
    ([66], "RR769", "Pearl White", "corner", "Corner Sofa with Console", 167000, {}),
    ([67], "RR782-Single-M", "Tan", "recliners", "Single Recliner", 58000, {"recliner": True}),
    ([68], "RR784", "Olive Green", "corner", "Corner Sofa", 175000, {}),
    ([69], "RR785", "Taupe", "corner", "Corner Sofa", 183000, {}),
    ([70], "RR795", "Rust", "corner", "Corner Sofa", 179000, {}),
    ([71], "RR815-3D+1+1", "Taupe", "recliners", "Recliner Sofa Set (3+1+1)", 245000, {"recliner": True}),
    ([72], "RR822", "Ivory", "corner", "Corner Sofa with Side Tables", 171000, {}),
    ([73], "RR826", "Lime Green", "corner", "Corner Sofa", 163000, {}),
    ([74], "RR832", "Denim Blue", "corner", "Corner Sofa", 171000, {}),
    ([75], "RR832", "Ash Grey", "corner", "Corner Sofa", 171000, {}),
    ([76], "RR833", "Sand", "corner", "Corner Sofa", 179000, {}),
    ([77], "RR837", "Navy Blue", "corner", "Corner Sofa", 171000, {}),
    ([78], "RR845", "Taupe", "corner", "Corner Sofa", 155000, {}),
    ([79], "RR846", "Sage Green", "recliners", "Single Recliner", 61000, {"recliner": True}),
    ([80], "RR615", "Beige", "corner", "Corner Sofa", 151000, {}),
    ([81], "RR750", "Brown", "corner", "Corner Sofa", 135000, {}),
    ([82], "RR775", "Olive Gold", "corner", "Corner Sofa", 175000, {}),
    ([83, 85], "RR827", "Sage", "corner", "Corner Sofa", 171000, {}),
    ([84], "RR827", "Cream & Espresso", "corner", "Corner Sofa", 171000, {}),
    ([86], "RR828", "Mustard", "corner", "Corner Sofa", 179000, {}),
    ([87], "RR831", "Sky Blue", "corner", "Corner Sofa", 163000, {}),
    ([88], "RR063", "Burnt Orange", "chairs", "Wing Chair", 34000, {"fabric_only": True}),
    ([89], "RR828", "Sage", "corner", "Corner Sofa", 179000, {}),
    ([90], "RR806", "Sage", "sets", "Tufted Sofa Set (3+1+1)", 146000, {}),
    ([91], "RR836", "Powder Blue", "corner", "Corner Sofa with Console", 155000, {}),
    ([92], "RR834", "Sage", "corner", "Corner Sofa", 187000, {}),
    ([93], "RR829-3+1+1", "Sage Grey", "sets", "Sofa Set (3+1+1)", 153000, {}),
    ([94], "RR701-D", "Taupe", "corner", "Corner Sofa", 143000, {}),
    ([95], "RR791", "Mint", "corner", "Corner Sofa", 151000, {}),
    ([96], "RR062", "Teal", "chairs", "Wing Chair", 32000, {"fabric_only": True}),
    ([97], "RR795", "Teal", "corner", "Corner Sofa", 179000, {}),
    ([98], "RR779", "Teak & Cane", "sets", "Wooden Cane Sofa Set", 96000, {}),
    ([99], "RR726", "Taupe", "corner", "L-Shaped Sofa with Chaise", 128000, {}),
]

FEATURED = {"RR798|Forest Green", "RR849|Cream & Espresso", "RR820-3D+1+1|Espresso", "RR802|Ivory & Teal",
            "RR811-3+1+1|Dove Grey", "RR788|Emerald Green", "RR827|Sage", "RR756|Ivory"}

WHAT = {
    "corner": "An L-shaped corner sofa with room for the whole family",
    "sets": "A complete sofa set for the living room",
    "recliners": "A recliner made for deep, easy comfort",
    "chairs": "A statement chair for a reading corner or bedroom",
    "signature": "A statement piece for the living room",
}


def slugify(text):
    out = "".join(c.lower() if c.isalnum() else "-" for c in text.replace("+", "-"))
    while "--" in out:
        out = out.replace("--", "-")
    return out.strip("-")


def build():
    codes = {}
    for _, code, *_ in P:
        codes[code] = codes.get(code, 0) + 1
    rows = []
    for pages, code, colour, cat, kind, price, opt in P:
        if "+" in code and "(" in kind:  # "RR811-3+1+1" already says 3+1+1
            kind = kind[: kind.index("(")].strip()
        if code.endswith("-CORNER"):  # "RR812-CORNER" already says corner
            kind = kind.replace("Corner Sofa", "Sofa")
        name = f"{code} {kind}, {colour}"
        slug = slugify(f"{code} {kind} {colour}")
        sku = code if codes[code] == 1 else f"{code}-{slugify(colour).upper()}"
        if opt.get("fabric_only"):
            specs = {"Model": code, "Colour": colour, "Material": FABRIC}
        elif opt.get("sofa_bed"):
            specs = {"Model": code, "Colour": colour, "Material": FABRIC,
                     "Frame": "Wood, plywood & sofa-cum-bed angle mechanism", "Seating": "High-quality foam"}
        else:
            frame = "Wood, plywood & recliner mechanism" if opt.get("mechanism") else FRAME
            seating = ("High-density soft foam & pocketed springs" if opt.get("pocketed")
                       else "High-density soft foam & pocket springs" if opt.get("high_density") else SEATING)
            specs = {"Model": code, "Colour": colour, "Material": FABRIC, "Frame": frame, "Seating": seating}
        specs["Care"] = CARE
        lower = kind.lower()
        if "Material" in specs and "Frame" in specs:
            frame_phrase = ("a wood & plywood frame with a recliner mechanism" if opt.get("mechanism")
                            else "a wood & plywood frame with a sofa-cum-bed mechanism" if opt.get("sofa_bed")
                            else "a wood & plywood frame")
            short = f"Model {code} {lower} in {colour.lower()}, on {frame_phrase}."
            body = (f"{WHAT[cat]}: model {code} in {colour.lower()} {FABRIC.lower()}, built on "
                    f"{frame_phrase} with {specs['Seating'].lower()} seating.")
        else:
            short = f"Model {code} {lower} in {colour.lower()} {FABRIC.lower()}."
            body = f"{WHAT[cat]}: model {code}, upholstered in {colour.lower()} {FABRIC.lower()}."
        body += ("\n\nSee it in person at our Palakkad showroom, or ask us about sizes, "
                 "fabrics and delivery before you order.")
        tags = {"corner": "sofa,corner-sofa", "sets": "sofa,sofa-set", "recliners": "recliner",
                "chairs": "chair,accent-chair", "signature": "statement"}[cat]
        tags += "," + slugify(colour)
        rows.append(dict(pages=pages, code=code, colour=colour, cat=cat, kind=kind, name=name, slug=slug,
                         sku=sku, price=price, specs=specs, short=short, description=body, tags=tags,
                         featured=f"{code}|{colour}" in FEATURED))
    slugs = [r["slug"] for r in rows]
    skus = [r["sku"] for r in rows]
    assert len(set(slugs)) == len(slugs), "duplicate slug"
    assert len(set(skus)) == len(skus), "duplicate sku"
    return rows


def q(value):
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, (int, float)):
        return f"{value:.2f}" if isinstance(value, float) else str(value)
    s = str(value).replace("\\", "\\\\").replace("'", "\\'").replace("\n", "\\n")
    return f"'{s}'"


def main():
    rows = build()
    images_dir = sys.argv[sys.argv.index("--images") + 1] if "--images" in sys.argv else None
    img_out = ROOT / "public" / "catalog" / "sofas"

    with (ROOT / "data" / "catalog" / "rarevo-sofa-catalog.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["sku", "name", "slug", "price_inr_placeholder", "category", "model", "colour",
                    "featured", "pdf_pages", "short_description"])
        for r in rows:
            w.writerow([r["sku"], r["name"], r["slug"], r["price"], CATEGORIES[r["cat"]][0], r["code"],
                        r["colour"], "yes" if r["featured"] else "", "+".join(str(p + 1) for p in r["pages"]),
                        r["short"]])

    cat_ids = {k: str(uuid.uuid5(NS, "category:" + v[1])) for k, v in CATEGORIES.items()}
    first_image = {}
    for r in rows:
        first_image.setdefault(r["cat"], f"/catalog/sofas/{r['slug']}-1.webp")

    sql = [
        "-- Rarevo's sofa catalogue, from the \"Rarevo Premium Furniture\" PDF.",
        "-- Generated by data/catalog/build-sofa-catalog.py; edit that, not this file.",
        "--",
        "-- Hides the sample catalogue (products archived, categories inactive: both",
        "-- restorable in admin) and adds 96 products in five categories. Prices are",
        "-- starting placeholders set by product type; update them in Admin > Offers",
        "-- & Prices.",
        "",
        "UPDATE products SET status = 'archived', featured = 0 WHERE sku LIKE 'RV-%';",
        "UPDATE categories SET is_active = 0;",
        "",
    ]
    vals = []
    for k, (name, slug, order, desc) in CATEGORIES.items():
        vals.append(f"({q(cat_ids[k])},{q(name)},{q(slug)},{q(desc)},{q(first_image[k])},NULL,{order},1,NULL,{q(NOW)},{q(NOW)})")
    sql.append("INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `image_url`, `parent_id`, "
               "`display_order`, `is_active`, `metadata`, `created_at`, `updated_at`) VALUES\n" + ",\n".join(vals) + ";\n")

    pvals, ivals = [], []
    for i, r in enumerate(rows):
        pid = str(uuid.uuid5(NS, "product:" + r["sku"]))
        meta = json.dumps({"specifications": r["specs"], "source": "Rarevo Premium Furniture PDF",
                           "price_is_placeholder": True})
        tags = json.dumps(r["tags"].split(","))
        seo = f"{r['name']} | Rarevo"
        # Newer products first in "newest": stagger created_at by catalogue order.
        created = f"2026-12-06 05:{59 - (i // 60):02d}:{59 - (i % 60):02d}.000"
        pvals.append("(" + ",".join([
            q(pid), q(r["name"]), q(r["slug"]), q(r["description"]), q(r["short"]), q(r["sku"]),
            f"{r['price']:.2f}", "NULL", "NULL", "'INR'", "10", "2", "'active'", q(r["featured"]),
            q(cat_ids[r["cat"]]), "'Rarevo'", q(tags), q(seo), q(r["short"]), q(meta), "NULL", "'primary'",
            q(CATEGORIES[r["cat"]][0]), "NULL", "1", "'deny'", "1", "NULL", "NULL", "NULL", "NULL", "1", "NULL",
            "NULL", "NULL", "NULL", q(created), q(created), q(created)]) + ")")
        for n, page in enumerate(r["pages"], start=1):
            url = f"/catalog/sofas/{r['slug']}-{n}.webp"
            ivals.append(f"({q(str(uuid.uuid5(NS, 'image:' + url)))},{q(pid)},{q(url)},{q(r['name'])},{n - 1},{q(n == 1)},{q(NOW)})")
            if images_dir:
                img_out.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(Path(images_dir) / f"p-{page:03d}.webp", img_out / f"{r['slug']}-{n}.webp")
    sql.append("INSERT INTO `products` (`id`, `name`, `slug`, `description`, `short_description`, `sku`, `price`, "
               "`compare_at_price`, `cost_price`, `currency`, `stock_quantity`, `low_stock_threshold`, `status`, "
               "`featured`, `category_id`, `brand`, `tags`, `seo_title`, `seo_description`, `metadata`, `badge_label`, "
               "`badge_tone`, `product_type`, `barcode`, `track_inventory`, `inventory_policy`, `requires_shipping`, "
               "`weight_grams`, `length_cm`, `width_cm`, `height_cm`, `min_purchase_quantity`, `max_purchase_quantity`, "
               "`sale_price`, `sale_starts_at`, `sale_ends_at`, `published_at`, `created_at`, `updated_at`) VALUES\n"
               + ",\n".join(pvals) + ";\n")
    sql.append("INSERT INTO `product_images` (`id`, `product_id`, `url`, `alt_text`, `display_order`, `is_primary`, "
               "`created_at`) VALUES\n" + ",\n".join(ivals) + ";\n")
    (ROOT / "db" / "migrations" / "007_rarevo_sofa_catalog.sql").write_text("\n".join(sql))

    by_cat = {}
    for r in rows:
        by_cat[r["cat"]] = by_cat.get(r["cat"], 0) + 1
    print(len(rows), "products,", len(ivals), "images,", by_cat)


if __name__ == "__main__":
    main()
