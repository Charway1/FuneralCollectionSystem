package com.example.funeral_collection_system.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "account_audit_event", indexes = {
        @Index(name = "idx_account_audit_subject_time", columnList = "subject_user_id, happened_at")
})
public class AccountAuditEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long auditEventId;

    @Column(name = "actor_username", nullable = false, length = 100)
    private String actorUsername;

    @Column(name = "subject_user_id")
    private Integer subjectUserId;

    @Column(name = "subject_username", nullable = false, length = 100)
    private String subjectUsername;

    @Column(nullable = false, length = 64)
    private String action;

    @Column(name = "happened_at", nullable = false)
    private Instant happenedAt;

    protected AccountAuditEvent() { }

    public AccountAuditEvent(String actorUsername, Integer subjectUserId, String subjectUsername,
                             String action, Instant happenedAt) {
        this.actorUsername = actorUsername;
        this.subjectUserId = subjectUserId;
        this.subjectUsername = subjectUsername;
        this.action = action;
        this.happenedAt = happenedAt;
    }

    public Long getAuditEventId() { return auditEventId; }
    public String getActorUsername() { return actorUsername; }
    public Integer getSubjectUserId() { return subjectUserId; }
    public String getSubjectUsername() { return subjectUsername; }
    public String getAction() { return action; }
    public Instant getHappenedAt() { return happenedAt; }
}
