-- Manual additive migration proposal. Do not run until the live schema has been
-- inspected and a current verified backup is available.
-- This intentionally creates no foreign key to contribution because the live
-- contribution column type and existing constraints have not been re-verified.

CREATE TABLE payment_attempt (
    payment_attempt_id INT NOT NULL AUTO_INCREMENT,
    contribution_id INT NOT NULL,
    internal_reference VARCHAR(36) NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    provider_code VARCHAR(64) NOT NULL,
    payment_method VARCHAR(64) NOT NULL,
    currency CHAR(3) NOT NULL,
    gross_amount DECIMAL(19,2) NOT NULL,
    fee_amount DECIMAL(19,2) NULL,
    net_settlement_amount DECIMAL(19,2) NULL,
    status VARCHAR(32) NOT NULL,
    provider_reference VARCHAR(120) NULL,
    provider_status_code VARCHAR(100) NULL,
    safe_failure_reason VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    last_verified_at DATETIME(6) NULL,
    completed_at DATETIME(6) NULL,
    version BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (payment_attempt_id),
    UNIQUE KEY uk_payment_attempt_internal_reference (internal_reference),
    UNIQUE KEY uk_payment_attempt_idempotency_key (idempotency_key),
    UNIQUE KEY uk_payment_attempt_provider_reference (provider_code, provider_reference),
    KEY idx_payment_attempt_contribution (contribution_id),
    KEY idx_payment_attempt_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE payment_audit_event (
    payment_audit_event_id INT NOT NULL AUTO_INCREMENT,
    payment_attempt_id INT NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    previous_status VARCHAR(32) NULL,
    new_status VARCHAR(32) NULL,
    actor_type VARCHAR(32) NOT NULL,
    actor_id VARCHAR(191) NULL,
    safe_reason VARCHAR(500) NULL,
    occurred_at DATETIME(6) NOT NULL,
    PRIMARY KEY (payment_audit_event_id),
    KEY idx_payment_audit_attempt_time (payment_attempt_id, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
