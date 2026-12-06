"""Writes data/catalog/rarevo-sample-catalog.csv: Rarevo's sample furniture.

Every product here is a SAMPLE placeholder, so the storefront, admin and
checkout can be reviewed before the showroom's own catalogue arrives. Names,
prices and dimensions are illustrative only; replace them with real products.
"""
import csv
from pathlib import Path

SAMPLE = "Sample product for preview: replace with a real Rarevo piece."
CARE = "Dust with a soft dry cloth. Keep out of direct sunlight and away from heat."

rows = [
    # sku, name, slug, price, category, parent, featured, tags, sizes, material, finish, dimensions, short, long
    ("RV-SO-001", "Aranya Three-Seater Sofa", "aranya-sofa", 148000, "Sofas", "Living Room", "yes", "sofa,living,bestseller",
     "3-Seater:10:148000, 4-Seater:8:172000", "Solid teak frame, high-resilience foam, bouclé upholstery", "Sage bouclé (shown); also oat linen",
     "3-Seater W 220 x D 95 x H 82 cm; 4-Seater W 260 cm",
     "A deep, generous sofa on a solid teak frame, upholstered in soft bouclé.",
     "The Aranya is built for long evenings: deep seats, plump back cushions and a solid teak frame that is made to last. Shown in sage bouclé."),
    ("RV-AC-001", "Kaveri Lounge Chair", "kaveri-lounge-chair", 46500, "Armchairs", "Living Room", "yes", "armchair,living",
     "", "Solid walnut legs, curved plywood shell, linen-blend upholstery", "Oat linen (shown); also sage", "W 82 x D 86 x H 88 cm",
     "A sculpted lounge chair whose curve wraps around you.",
     "The Kaveri's rounded shell and low seat make it the easiest chair in the room to sink into, on tapered solid walnut legs."),
    ("RV-AC-002", "Nila Swivel Chair", "nila-swivel-chair", 38900, "Armchairs", "Living Room", "", "armchair,swivel,living",
     "", "Steel swivel base with brushed brass finish, velvet upholstery", "Terracotta velvet", "W 76 x D 74 x H 80 cm",
     "A compact swivel chair in rich terracotta velvet.",
     "Small enough for a reading corner, generous enough for a long chat: the Nila turns smoothly on a brushed brass base."),
    ("RV-CT-001", "Halo Teak Coffee Table", "halo-teak-coffee-table", 32500, "Coffee Tables", "Living Room", "yes", "table,teak,living",
     "", "Solid teak top and pedestal", "Natural teak oil", "Diameter 100 x H 38 cm",
     "A round solid teak coffee table on a sculpted pedestal.",
     "The Halo's round top keeps the room flowing, and its single pedestal leaves space for feet and floor cushions."),
    ("RV-BD-001", "Malabar Platform Bed", "malabar-platform-bed", 112000, "Beds", "Bedroom", "yes", "bed,teak,bedroom",
     "Queen:9:112000, King:8:126000", "Solid teak frame, upholstered headboard", "Oat upholstery, natural teak",
     "Queen W 168 x L 213 cm; King W 198 x L 213 cm",
     "A low platform bed in solid teak with a softly upholstered headboard.",
     "Calm and grounded, the Malabar pairs a solid teak base with a channel-stitched headboard. Mattress not included."),
    ("RV-BD-002", "Sahya Upholstered Bed", "sahya-upholstered-bed", 134000, "Beds", "Bedroom", "", "bed,upholstered,bedroom",
     "Queen:8:134000, King:8:149000", "Solid hardwood frame, fully upholstered", "Sage velvet",
     "Queen W 172 x L 215 cm; King W 202 x L 215 cm",
     "A fully upholstered bed with a tall channel-tufted headboard.",
     "The Sahya brings a hotel-suite feel to the bedroom with its tall, softly tufted sage headboard. Mattress not included."),
    ("RV-BS-001", "Ira Bedside Table", "ira-bedside-table", 18900, "Bedside Tables", "Bedroom", "", "bedside,walnut,bedroom",
     "", "Solid walnut with brass pull", "Natural walnut", "W 50 x D 40 x H 55 cm",
     "A neat walnut bedside table with one soft-close drawer.",
     "Room for a lamp, a book and a glass of water, with a soft-close drawer for everything else."),
    ("RV-WR-001", "Veda Three-Door Wardrobe", "veda-wardrobe", 164000, "Wardrobes", "Bedroom", "", "wardrobe,oak,bedroom",
     "", "Engineered oak with solid oak trim", "Light oak", "W 180 x D 60 x H 210 cm",
     "A tall three-door wardrobe in light oak with brass handles.",
     "Hanging space, shelves and a drawer bank behind three quiet oak doors."),
    ("RV-DT-001", "Palakkad Teak Dining Table", "palakkad-teak-dining-table", 96000, "Dining Tables", "Dining", "yes", "dining,teak,table",
     "6-Seater:9:96000, 8-Seater:8:118000", "Solid teak", "Natural teak oil",
     "6-Seater L 180 x W 90 x H 76 cm; 8-Seater L 220 cm",
     "A solid teak dining table made for long family meals.",
     "Simple, strong and warm to the touch, the Palakkad table is the centre of a home that loves to gather."),
    ("RV-DC-001", "Tara Dining Chair", "tara-dining-chair", 14800, "Dining Chairs", "Dining", "", "dining,chair",
     "", "Solid walnut frame, upholstered seat and back", "Oat linen (shown); also sage", "W 48 x D 54 x H 82 cm",
     "A comfortable upholstered dining chair on a walnut frame. Sold individually.",
     "Curved back, padded seat and a slim walnut frame: the Tara is made for lingering after dinner. Sold individually."),
    ("RV-SB-001", "Kora Fluted Sideboard", "kora-sideboard", 78000, "Sideboards", "Dining", "", "sideboard,walnut,dining",
     "", "Walnut veneer over solid hardwood, fluted doors", "Natural walnut", "W 180 x D 45 x H 75 cm",
     "A fluted walnut sideboard with three doors and adjustable shelves.",
     "The Kora's fluted doors catch the light and hide crockery, linen and everything in between."),
    ("RV-DK-001", "Atelier Writing Desk", "atelier-writing-desk", 54000, "Desks", "Workspace", "", "desk,walnut,workspace",
     "", "Solid walnut", "Natural walnut", "W 140 x D 65 x H 76 cm",
     "A slim walnut writing desk with a single drawer.",
     "A desk that looks as good from the doorway as it works from the chair, with a drawer for the essentials."),
    ("RV-OC-001", "Ergo Leather Office Chair", "ergo-leather-office-chair", 42000, "Office Chairs", "Workspace", "", "chair,office,workspace",
     "", "Leather upholstery, aluminium swivel base", "Cognac leather", "W 60 x D 60 x H 92-102 cm",
     "A height-adjustable swivel chair in cognac leather.",
     "Supportive enough for long working days and handsome enough for a study at home."),
    ("RV-BK-001", "Grid Teak Bookcase", "grid-teak-bookcase", 62000, "Bookcases", "Workspace", "", "bookcase,teak,workspace",
     "", "Solid teak", "Natural teak oil", "W 100 x D 35 x H 180 cm",
     "A tall solid teak bookcase with five generous shelves.",
     "Room for a library, a collection, or both, in timber that only gets better with age."),
    ("RV-LT-001", "Arc Floor Lamp", "arc-floor-lamp", 16500, "Lighting", "Decor & Lighting", "", "lighting,lamp,decor",
     "", "Brushed brass, linen shade", "Brass and oat", "H 185 cm, reach 60 cm",
     "A brass arc floor lamp with a soft linen shade.",
     "A warm pool of light over a sofa or reading chair, on a slim brushed brass arc."),
    ("RV-MR-001", "Oval Walnut Mirror", "oval-walnut-mirror", 21000, "Mirrors", "Decor & Lighting", "", "mirror,walnut,decor",
     "", "Solid walnut frame, bevelled glass", "Natural walnut", "W 60 x H 90 cm",
     "A tall oval mirror in a solid walnut frame.",
     "Hang it in a hallway or above a console to bring light and depth to the room."),
    ("RV-MB-001", "Heritage Rosewood Easy Chair", "heritage-rosewood-easy-chair", 210000, "Armchairs", "Living Room", "yes",
     "armchair,rosewood,members-only", "", "Solid rosewood, hand-finished, cushions in sage linen", "Rosewood, sage linen",
     "W 70 x D 82 x H 78 cm",
     "Members' collection: a hand-finished rosewood easy chair.",
     "A members' collection piece: a solid rosewood easy chair, hand-finished, with loose sage linen cushions."),
    ("RV-MB-002", "Sculpted Marble Dining Table", "sculpted-marble-dining-table", 340000, "Dining Tables", "Dining", "",
     "dining,marble,members-only", "", "Honed marble top on a sculpted stone base", "White marble",
     "L 200 x W 100 x H 76 cm",
     "Members' collection: a honed marble table on a sculpted base.",
     "A members' collection piece: a honed white marble top on a single sculpted base, seating six to eight."),
]

out = Path(__file__).with_name("rarevo-sample-catalog.csv")
with out.open("w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["sku", "name", "slug", "price", "brand", "category", "parent_category", "status", "featured", "stock",
                "short_description", "description", "seo_title", "seo_description", "tags", "sizes",
                "material", "finish", "dimensions", "care"])
    for (sku, name, slug, price, cat, parent, featured, tags, sizes, material, finish, dims, short, long) in rows:
        stock = 0 if sizes else 8
        w.writerow([sku, name, slug, f"{price:.2f}", "Rarevo", cat, parent, "active", featured, stock,
                    short, f"{long}\n\n{SAMPLE}", f"{name} | Rarevo", short, tags, sizes,
                    material, finish, dims, CARE])
print(out, len(rows))
