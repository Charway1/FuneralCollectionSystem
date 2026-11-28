package com.example.funeral_collection_system.dto;

import com.example.funeral_collection_system.model.PaymentAttemptStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentAttemptResponse(
        Integer paymentAttemptId,
        Integer contributionId,
        String internalReference,
        String providerCode,
        String paymentMethod,
        String currency,
        BigDecimal grossAmount,
        BigDecimal feeAmount,
        BigDecimal netSettlementAmount,
        PaymentAttemptStatus status,
        String providerReference,
        String providerStatusCode,
        String safeFailureReason,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime lastVerifiedAt,
        LocalDateTime completedAt,
        String checkoutUrl) {
}
