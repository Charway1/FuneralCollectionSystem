package com.example.funeral_collection_system.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "fund_collection")
public class FundCollection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "fund_id")
    private Integer fundId;

    @Column(name = "funeral_id")
    private Integer funeralId;

    @Column(name = "total_amount")
    private BigDecimal totalAmount;

    @Column(name = "target_amount")
    private BigDecimal targetAmount;

    @Column(name = "collected_date")
    private LocalDate collectedDate;

    public FundCollection() {
    }

    public Integer getFundId() {
        return fundId;
    }

    public void setFundId(Integer fundId) {
        this.fundId = fundId;
    }

    public Integer getFuneralId() {
        return funeralId;
    }

    public void setFuneralId(Integer funeralId) {
        this.funeralId = funeralId;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public BigDecimal getTargetAmount() {
        return targetAmount;
    }

    public void setTargetAmount(BigDecimal targetAmount) {
        this.targetAmount = targetAmount;
    }

    public LocalDate getCollectedDate() {
        return collectedDate;
    }

    public void setCollectedDate(LocalDate collectedDate) {
        this.collectedDate = collectedDate;
    }

}