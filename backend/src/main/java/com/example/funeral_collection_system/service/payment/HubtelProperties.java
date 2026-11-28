package com.example.funeral_collection_system.service.payment;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;

@ConfigurationProperties(prefix = "payments.hubtel")
public record HubtelProperties(
        boolean sandboxEnabled,
        String apiId,
        String apiKey,
        String collectionAccount,
        String callbackBaseUrl,
        String callbackSecret,
        String frontendReturnUrl) {

    public boolean isReady() {
        return sandboxEnabled
                && hasText(apiId)
                && hasText(apiKey)
                && hasText(collectionAccount)
                && isPublicHttpsUrl(callbackBaseUrl)
                && hasText(frontendReturnUrl)
                && callbackSecret != null
                && callbackSecret.length() >= 32;
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private boolean isPublicHttpsUrl(String value) {
        if (!hasText(value)) return false;
        try {
            URI uri = URI.create(value);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null;
        } catch (IllegalArgumentException invalidUrl) {
            return false;
        }
    }
}
