-- Customer enquiries: the contact form, "enquire about this product" on an
-- out-of-stock item, "request a perfume we don't list yet" and wholesale
-- requests. One table, told apart by `type`, so staff work a single inbox.
-- Personal data: readable by server code only, like the newsletter list.
CREATE TABLE enquiries (
    id CHAR(36) NOT NULL PRIMARY KEY,
    type ENUM('contact', 'product_request', 'stock', 'wholesale') NOT NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(191) NOT NULL,
    phone VARCHAR(40) NULL,
    company VARCHAR(160) NULL,
    product_id CHAR(36) NULL,
    product_name VARCHAR(255) NULL,
    quantity INT NULL,
    message TEXT NULL,
    status ENUM('new', 'in_progress', 'closed') NOT NULL DEFAULT 'new',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_enquiries_inbox (status, created_at),
    CONSTRAINT fk_enquiry_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
