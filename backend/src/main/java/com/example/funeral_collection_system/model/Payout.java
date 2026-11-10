package com.example.funeral_collection_system.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "payout")
public class Payout {

    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Id
    @Column(name = "payout_id")
    private Integer payoutId;

    @ManyToOne
    @JoinColumn(name = "funeral_id")
    private Funeral funeral;

    private BigDecimal amount;

    @Column(name = "recipient_name")
    private String recipientName;

    @Column(name = "payout_date")
    private LocalDate payoutDate;

    public Payout() {
    }

    // Generate getters and setters

    public Integer getPayoutId() {
        return payoutId;
    }

    public void setPayoutId(Integer payoutId) {
        this.payoutId = payoutId;
    }

    public Funeral getFuneral() {
        return funeral;
    }

    public void setFuneral(Funeral funeral) {
        this.funeral = funeral;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getRecipientName() {
        return recipientName;
    }

    public void setRecipientName(String recipientName) {
        this.recipientName = recipientName;
    }

    public LocalDate getPayoutDate() {
        return payoutDate;
    }

    public void setPayoutDate(LocalDate payoutDate) {
        this.payoutDate = payoutDate;
    }
}