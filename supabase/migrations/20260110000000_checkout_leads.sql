-- Abandoned checkouts: what a shopper typed at checkout, saved as they type,
-- so staff can follow up when no order is placed. Server reads and writes only.
CREATE TABLE IF NOT EXISTS checkout_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    token UUID NOT NULL UNIQUE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name TEXT,
    email TEXT,
    phone TEXT,
    address JSONB NOT NULL DEFAULT '{}'::jsonb,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    cart_total NUMERIC(12,2) NOT NULL DEFAULT 0,
    currency TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'contacted', 'converted', 'dismissed')),
    order_number TEXT,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    converted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_checkout_leads_inbox ON checkout_leads(status, updated_at DESC);

ALTER TABLE checkout_leads ENABLE ROW LEVEL SECURITY;
-- No anon policy: a list of names and phone numbers must never be readable with the public key.
