-- Rarevo category names, order, copy and pictures. Re-runnable.
-- Run after the catalogue import (it creates the rows).
UPDATE categories SET name = 'Living Room', display_order = 1, image_url = '/brand/rooms/living.webp',
  description = 'Living room furniture from Rarevo: sofas, lounge chairs and coffee tables chosen for their craft and comfort.'
  WHERE slug = 'living-room';
UPDATE categories SET name = 'Bedroom', display_order = 2, image_url = '/brand/rooms/bedroom.webp',
  description = 'Bedroom furniture from Rarevo: beds, bedside tables and wardrobes in solid timber and soft upholstery.'
  WHERE slug = 'bedroom';
UPDATE categories SET name = 'Dining', display_order = 3, image_url = '/brand/rooms/dining.webp',
  description = 'Dining furniture from Rarevo: dining tables, chairs and sideboards made for long meals together.'
  WHERE slug = 'dining';
UPDATE categories SET name = 'Workspace', display_order = 4, image_url = '/brand/rooms/workspace.webp',
  description = 'Home office furniture from Rarevo: writing desks, office chairs and bookcases.'
  WHERE slug = 'workspace';
UPDATE categories SET name = 'Decor & Lighting', display_order = 5, image_url = '/brand/rooms/decor.webp',
  description = 'Lamps and mirrors from Rarevo to finish a room.'
  WHERE slug = 'decor-lighting';
UPDATE categories SET display_order = 1, image_url = '/samples/products/aranya-sofa-1.webp', description = 'Sofas from Rarevo: deep seats, honest frames and upholstery made to last.' WHERE slug = 'sofas';
UPDATE categories SET display_order = 2, image_url = '/samples/products/kaveri-lounge-chair-1.webp', description = 'Armchairs, lounge chairs and swivel chairs from Rarevo.' WHERE slug = 'armchairs';
UPDATE categories SET display_order = 3, image_url = '/samples/products/halo-teak-coffee-table-1.webp', description = 'Coffee tables in solid timber from Rarevo.' WHERE slug = 'coffee-tables';
UPDATE categories SET display_order = 1, image_url = '/samples/products/malabar-platform-bed-1.webp', description = 'Beds from Rarevo, in solid timber and tailored upholstery.' WHERE slug = 'beds';
UPDATE categories SET display_order = 2, image_url = '/samples/products/ira-bedside-table-1.webp', description = 'Bedside tables from Rarevo.' WHERE slug = 'bedside-tables';
UPDATE categories SET display_order = 3, image_url = '/samples/products/veda-wardrobe-1.webp', description = 'Wardrobes from Rarevo.' WHERE slug = 'wardrobes';
UPDATE categories SET display_order = 1, image_url = '/samples/products/palakkad-teak-dining-table-1.webp', description = 'Dining tables from Rarevo.' WHERE slug = 'dining-tables';
UPDATE categories SET display_order = 2, image_url = '/samples/products/tara-dining-chair-1.webp', description = 'Dining chairs from Rarevo.' WHERE slug = 'dining-chairs';
UPDATE categories SET display_order = 3, image_url = '/samples/products/kora-sideboard-1.webp', description = 'Sideboards from Rarevo.' WHERE slug = 'sideboards';
UPDATE categories SET display_order = 1, image_url = '/samples/products/atelier-writing-desk-1.webp', description = 'Desks from Rarevo.' WHERE slug = 'desks';
UPDATE categories SET display_order = 2, image_url = '/samples/products/ergo-leather-office-chair-1.webp', description = 'Office chairs from Rarevo.' WHERE slug = 'office-chairs';
UPDATE categories SET display_order = 3, image_url = '/samples/products/grid-teak-bookcase-1.webp', description = 'Bookcases from Rarevo.' WHERE slug = 'bookcases';
UPDATE categories SET display_order = 1, image_url = '/samples/products/arc-floor-lamp-1.webp', description = 'Floor and table lamps from Rarevo.' WHERE slug = 'lighting';
UPDATE categories SET display_order = 2, image_url = '/samples/products/oval-walnut-mirror-1.webp', description = 'Mirrors from Rarevo.' WHERE slug = 'mirrors';
