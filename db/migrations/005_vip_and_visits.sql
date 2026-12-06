-- Rarevo VIP: members' collection access and private showroom visits.
--
-- users.is_vip    : staff mark a customer as a VIP member in Admin > Members.
--                   VIPs can buy products tagged "members-only".
-- enquiries       : two new kinds, 'visit' (a private showroom visit request,
--                   with the preferred date and time) and 'membership' (a
--                   customer asking to join). Both land in Admin > Enquiries.

ALTER TABLE users
    ADD COLUMN is_vip TINYINT(1) NOT NULL DEFAULT 0 AFTER role;

ALTER TABLE enquiries
    MODIFY type ENUM('contact', 'product_request', 'stock', 'wholesale', 'visit', 'membership') NOT NULL;

ALTER TABLE enquiries
    ADD COLUMN visit_date DATE NULL AFTER message,
    ADD COLUMN visit_time VARCHAR(40) NULL AFTER visit_date;
