package com.example.funeral_collection_system.service.payment;

import java.math.BigDecimal;

public record PaymentProviderCommand(
        Integer attemptId,
        String internalReference,
        String providerReference,
        Integer contributionId,
        BigDecimal amount,
        String currency,
        String methodCode) {
}
