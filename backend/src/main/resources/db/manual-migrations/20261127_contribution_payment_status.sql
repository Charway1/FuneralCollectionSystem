-- REVIEW ONLY: do not execute until the live contribution schema is checked and a current backup is verified.
-- Existing contribution rows are treated as already paid records and receive SUCCESSFUL.
-- This migration preserves all rows and adds no foreign keys or destructive operations.

ALTER TABLE `contribution`
    ADD COLUMN `payment_status` VARCHAR(32) NOT NULL DEFAULT 'SUCCESSFUL',
    ADD COLUMN `refunded_amount` DECIMAL(19, 2) NOT NULL DEFAULT 0.00;
