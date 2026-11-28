package com.example.funeral_collection_system.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "payment_attempt", indexes = {
        @Index(name = "idx_payment_attempt_contribution", columnList = "contribution_id"),
        @Index(name = "idx_payment_attempt_status", columnList = "status")
}, uniqueConstraints = {
        @UniqueConstraint(name = "uk_payment_attempt_internal_reference", columnNames = "internal_reference"),
        @UniqueConstraint(name = "uk_payment_attempt_idempotency_key", columnNames = "idempotency_key"),
        @UniqueConstraint(name = "uk_payment_attempt_provider_reference",
                columnNames = {"provider_code", "provider_reference"})
})
public class PaymentAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payment_attempt_id")
    private Integer paymentAttemptId;

    // Kept as a scalar ID to follow the existing contribution model and avoid assuming
    // the live database's foreign-key definition before its schema is reviewed.
    @Column(name = "contribution_id", nullable = false)
    private Integer contributionId;

    @Column(name = "internal_reference", nullable = false, length = 36, updatable = false)
    private String internalReference;

    @Column(name = "idempotency_key", nullable = false, length = 128, updatable = false)
    private String idempotencyKey;

    @Column(name = "provider_code", nullable = false, length = 64)
    private String providerCode;

    @Column(name = "payment_method", nullable = false, length = 64)
    private String paymentMethod;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency;

    @Column(name = "gross_amount", nullable = false, precision = 19, scale = 2)
    private BigDecimal grossAmount;

    @Column(name = "fee_amount", precision = 19, scale = 2)
    private BigDecimal feeAmount;

    @Column(name = "net_settlement_amount", precision = 19, scale = 2)
    private BigDecimal netSettlementAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 32)
    private PaymentAttemptStatus status;

    @Column(name = "provider_reference", length = 120)
    private String providerReference;

    @Column(name = "provider_status_code", length = 100)
    private String providerStatusCode;

    @Column(name = "safe_failure_reason", length = 500)
    private String safeFailureReason;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "last_verified_at")
    private LocalDateTime lastVerifiedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public Integer getPaymentAttemptId() { return paymentAttemptId; }
    public void setPaymentAttemptId(Integer paymentAttemptId) { this.paymentAttemptId = paymentAttemptId; }
    public Integer getContributionId() { return contributionId; }
    public void setContributionId(Integer contributionId) { this.contributionId = contributionId; }
    public String getInternalReference() { return internalReference; }
    public void setInternalReference(String internalReference) { this.internalReference = internalReference; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getProviderCode() { return providerCode; }
    public void setProviderCode(String providerCode) { this.providerCode = providerCode; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public BigDecimal getGrossAmount() { return grossAmount; }
    public void setGrossAmount(BigDecimal grossAmount) { this.grossAmount = grossAmount; }
    public BigDecimal getFeeAmount() { return feeAmount; }
    public void setFeeAmount(BigDecimal feeAmount) { this.feeAmount = feeAmount; }
    public BigDecimal getNetSettlementAmount() { return netSettlementAmount; }
    public void setNetSettlementAmount(BigDecimal netSettlementAmount) { this.netSettlementAmount = netSettlementAmount; }
    public PaymentAttemptStatus getStatus() { return status; }
    public void setStatus(PaymentAttemptStatus status) { this.status = status; }
    public String getProviderReference() { return providerReference; }
    public void setProviderReference(String providerReference) { this.providerReference = providerReference; }
    public String getProviderStatusCode() { return providerStatusCode; }
    public void setProviderStatusCode(String providerStatusCode) { this.providerStatusCode = providerStatusCode; }
    public String getSafeFailureReason() { return safeFailureReason; }
    public void setSafeFailureReason(String safeFailureReason) { this.safeFailureReason = safeFailureReason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public LocalDateTime getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(LocalDateTime lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
    public long getVersion() { return version; }
}
