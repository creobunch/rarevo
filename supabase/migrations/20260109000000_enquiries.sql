-- Customer enquiries: the contact form, "enquire about this product" on an
-- out-of-stock item, "request a perfume we don't list yet" and wholesale
-- requests. One table, told apart by `type`, so staff work a single inbox.
CREATE TABLE IF NOT EXISTS enquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL CHECK (type IN ('contact', 'product_request', 'stock', 'wholesale')),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT,
    quantity INTEGER,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_inbox ON enquiries(status, created_at DESC);

ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
-- No anon policy, as with newsletter_subscribers: server writes and reads only.
