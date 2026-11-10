package com.example.funeral_collection_system.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "auth_challenge", indexes = {
        @Index(name = "idx_auth_challenge_user_purpose_created", columnList = "user_id, purpose, created_at"),
        @Index(name = "idx_auth_challenge_code", columnList = "purpose, channel, consumed_at")
})
public class AuthChallenge {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long challengeId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private AuthChallengePurpose purpose;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AuthChallengeChannel channel;

    @Column(name = "code_hash", nullable = false, length = 100)
    private String codeHash;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "consumed_at")
    private Instant consumedAt;

    @Column(nullable = false)
    private int attempts;

    protected AuthChallenge() { }

    public AuthChallenge(User user, AuthChallengePurpose purpose, AuthChallengeChannel channel,
                         String codeHash, Instant createdAt, Instant expiresAt) {
        this.user = user;
        this.purpose = purpose;
        this.channel = channel;
        this.codeHash = codeHash;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public Long getChallengeId() { return challengeId; }
    public User getUser() { return user; }
    public AuthChallengePurpose getPurpose() { return purpose; }
    public AuthChallengeChannel getChannel() { return channel; }
    public String getCodeHash() { return codeHash; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getConsumedAt() { return consumedAt; }
    public int getAttempts() { return attempts; }
    public void setConsumedAt(Instant consumedAt) { this.consumedAt = consumedAt; }
    public void incrementAttempts() { this.attempts++; }
}
