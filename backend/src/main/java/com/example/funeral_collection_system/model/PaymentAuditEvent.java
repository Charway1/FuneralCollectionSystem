package com.example.funeral_collection_system.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

/** Stores safe metadata only; provider payloads and credentials must never be recorded here. */
@Entity
@Table(name = "payment_audit_event", indexes = {
        @Index(name = "idx_payment_audit_attempt_time", columnList = "payment_attempt_id, occurred_at")
})
public class PaymentAuditEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payment_audit_event_id")
    private Integer paymentAuditEventId;

    @Column(name = "payment_attempt_id", nullable = false)
    private Integer paymentAttemptId;

    @Column(name = "event_type", nullable = false, length = 40)
    private String eventType;

    @Column(name = "previous_status", length = 32)
    private String previousStatus;

    @Column(name = "new_status", length = 32)
    private String newStatus;

    @Column(name = "actor_type", nullable = false, length = 32)
    private String actorType;

    @Column(name = "actor_id", length = 191)
    private String actorId;

    @Column(name = "safe_reason", length = 500)
    private String safeReason;

    @Column(name = "occurred_at", nullable = false)
    private LocalDateTime occurredAt;

    @PrePersist
    void onCreate() {
        if (occurredAt == null) {
            occurredAt = LocalDateTime.now(ZoneOffset.UTC);
        }
    }

    public Integer getPaymentAuditEventId() { return paymentAuditEventId; }
    public Integer getPaymentAttemptId() { return paymentAttemptId; }
    public void setPaymentAttemptId(Integer paymentAttemptId) { this.paymentAttemptId = paymentAttemptId; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getPreviousStatus() { return previousStatus; }
    public void setPreviousStatus(String previousStatus) { this.previousStatus = previousStatus; }
    public String getNewStatus() { return newStatus; }
    public void setNewStatus(String newStatus) { this.newStatus = newStatus; }
    public String getActorType() { return actorType; }
    public void setActorType(String actorType) { this.actorType = actorType; }
    public String getActorId() { return actorId; }
    public void setActorId(String actorId) { this.actorId = actorId; }
    public String getSafeReason() { return safeReason; }
    public void setSafeReason(String safeReason) { this.safeReason = safeReason; }
    public LocalDateTime getOccurredAt() { return occurredAt; }
}
