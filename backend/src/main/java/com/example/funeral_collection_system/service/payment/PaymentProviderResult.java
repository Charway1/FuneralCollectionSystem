package com.example.funeral_collection_system.service.payment;

import com.example.funeral_collection_system.model.PaymentAttemptStatus;

import java.math.BigDecimal;

/** A provider adapter must set SUCCESSFUL only after trustworthy provider confirmation. */
public record PaymentProviderResult(
        PaymentAttemptStatus status,
        String providerReference,
        String providerStatusCode,
        BigDecimal feeAmount,
        BigDecimal netSettlementAmount,
        String safeFailureReason) {
}
