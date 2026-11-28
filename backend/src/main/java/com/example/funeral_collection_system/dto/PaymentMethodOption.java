package com.example.funeral_collection_system.dto;

public record PaymentMethodOption(
        String providerCode,
        String methodCode,
        String displayName,
        String currency) {
}
