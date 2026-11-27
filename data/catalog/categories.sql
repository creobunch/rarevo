-- Little Cherries category names, order and copy. Re-runnable.
-- Run after the catalogue import (it creates the rows).
UPDATE categories SET name = 'Girls', display_order = 1,
  description = 'Girls'' clothing for ages 2 to 8: soft 100% cotton dresses in playful prints, with bows, pockets of joy and room to twirl. Delivered across the UAE.'
  WHERE slug = 'girls';
UPDATE categories SET name = 'Boys', display_order = 2,
  description = 'Boys'' clothing for ages 2 to 8: 100% cotton T-shirts, polo and cargo shorts sets and full-sleeve cargo sets in bright, characterful prints. Delivered across the UAE.'
  WHERE slug = 'boys';
UPDATE categories SET name = 'Unisex', display_order = 3,
  description = 'Unisex kids'' co-ord sets for ages 2 to 8: matching drop-shoulder T-shirts and shorts in all-over cotton prints that suit girls and boys alike.'
  WHERE slug = 'unisex';
UPDATE categories SET name = 'Dresses', display_order = 1,
  description = 'Cotton dresses and frocks for girls aged 2 to 8, in prints from cherries and daisies to moons and seashells. Breathable, easy to wash and made for twirling.'
  WHERE slug = 'dresses';
UPDATE categories SET name = 'T-Shirts', display_order = 1,
  description = 'Kids'' 100% cotton T-shirts for ages 2 to 8 with fun character prints: lions, bears, puppies, skaters and explorers.'
  WHERE slug = 't-shirts';
UPDATE categories SET name = 'Polo Sets', display_order = 2,
  description = 'Boys'' polo T-shirt and cargo shorts sets for ages 2 to 8: coordinated two-piece cotton outfits for outings and everyday wear.'
  WHERE slug = 'polo-sets';
UPDATE categories SET name = 'Cargo Sets', display_order = 3,
  description = 'Full-sleeve T-shirt and cargo pant sets for boys aged 2 to 8, in soft cotton with adventure-ready prints.'
  WHERE slug = 'cargo-sets';
UPDATE categories SET name = 'Co-ord Sets', display_order = 1,
  description = 'Matching co-ord sets for kids aged 2 to 8: drop-shoulder cotton T-shirts with shorts in all-over prints, for girls and boys.'
  WHERE slug = 'co-ord-sets';
UPDATE categories SET image_url = '/brand/categories/dresses.webp' WHERE slug = 'dresses';
UPDATE categories SET image_url = '/brand/categories/t-shirts.webp' WHERE slug = 't-shirts';
UPDATE categories SET image_url = '/brand/categories/polo-sets.webp' WHERE slug = 'polo-sets';
UPDATE categories SET image_url = '/brand/categories/cargo-sets.webp' WHERE slug = 'cargo-sets';
UPDATE categories SET image_url = '/brand/categories/co-ord-sets.webp' WHERE slug = 'co-ord-sets';
UPDATE categories SET image_url = '/brand/categories/girls.webp' WHERE slug = 'girls';
UPDATE categories SET image_url = '/brand/categories/boys.webp' WHERE slug = 'boys';
UPDATE categories SET image_url = '/brand/categories/unisex.webp' WHERE slug = 'unisex';
