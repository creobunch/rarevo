-- Abandoned checkouts: what a shopper typed at checkout, saved as they type,
-- so staff can follow up when no order is placed. Keyed by a random token the
-- browser holds for that checkout. Personal data: server code reads it only.
-- (The app also creates this table on first use, for hosts where migrations
-- are not run on deploy; the definition there must match this one.)
CREATE TABLE IF NOT EXISTS checkout_leads (
    id CHAR(36) NOT NULL PRIMARY KEY,
    token CHAR(36) NOT NULL,
    user_id CHAR(36) NULL,
    name VARCHAR(160) NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(40) NULL,
    address JSON NOT NULL,
    items JSON NOT NULL,
    cart_total DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency VARCHAR(8) NULL,
    status ENUM('open', 'contacted', 'converted', 'dismissed') NOT NULL DEFAULT 'open',
    order_number VARCHAR(40) NULL,
    admin_notes TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    converted_at DATETIME(3) NULL,
    UNIQUE KEY uq_checkout_leads_token (token),
    KEY idx_checkout_leads_inbox (status, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
