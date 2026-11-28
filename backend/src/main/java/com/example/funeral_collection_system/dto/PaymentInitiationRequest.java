package com.example.funeral_collection_system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PaymentInitiationRequest(
        @NotBlank @Size(max = 64) String providerCode,
        @NotBlank @Size(max = 64) String methodCode,
        @NotBlank @Pattern(regexp = "(?i)[A-Z]{3}") String currency) {
}
