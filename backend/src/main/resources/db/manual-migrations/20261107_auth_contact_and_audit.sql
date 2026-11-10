-- REVIEW ONLY: do not execute until existing user contact data and schema are checked.
-- Allows NULL contacts for existing/bootstrap accounts; newly provisioned accounts require both.
-- Before applying, verify there are no duplicate existing usernames and take a verified backup.

ALTER TABLE `user`
    ADD COLUMN `full_name` VARCHAR(160) NULL,
    ADD COLUMN `email` VARCHAR(254) NULL,
    ADD COLUMN `phone` VARCHAR(16) NULL,
    ADD COLUMN `email_verified` BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN `phone_verified` BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT `uk_user_username` UNIQUE (`username`),
    ADD CONSTRAINT `uk_user_email` UNIQUE (`email`),
    ADD CONSTRAINT `uk_user_phone` UNIQUE (`phone`);

CREATE TABLE `auth_challenge` (
    `challenge_id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` INT NOT NULL,
    `purpose` VARCHAR(32) NOT NULL,
    `channel` VARCHAR(16) NOT NULL,
    `code_hash` VARCHAR(100) NOT NULL,
    `created_at` TIMESTAMP(6) NOT NULL,
    `expires_at` TIMESTAMP(6) NOT NULL,
    `consumed_at` TIMESTAMP(6) NULL,
    `attempts` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (`challenge_id`),
    KEY `idx_auth_challenge_user_purpose_created` (`user_id`, `purpose`, `created_at`),
    KEY `idx_auth_challenge_code` (`purpose`, `channel`, `consumed_at`),
    CONSTRAINT `fk_auth_challenge_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
);

CREATE TABLE `account_audit_event` (
    `audit_event_id` BIGINT NOT NULL AUTO_INCREMENT,
    `actor_username` VARCHAR(100) NOT NULL,
    `subject_user_id` INT NULL,
    `subject_username` VARCHAR(100) NOT NULL,
    `action` VARCHAR(64) NOT NULL,
    `happened_at` TIMESTAMP(6) NOT NULL,
    PRIMARY KEY (`audit_event_id`),
    KEY `idx_account_audit_subject_time` (`subject_user_id`, `happened_at`)
);
