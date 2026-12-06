-- Rarevo VIP: members' collection access and private showroom visits.
-- Mirrors db/migrations/005_vip_and_visits.sql for Supabase deployments.

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_vip BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE enquiries DROP CONSTRAINT IF EXISTS enquiries_type_check;
ALTER TABLE enquiries ADD CONSTRAINT enquiries_type_check
    CHECK (type IN ('contact', 'product_request', 'stock', 'wholesale', 'visit', 'membership'));

ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS visit_date DATE;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS visit_time TEXT;
