package com.example.funeral_collection_system.dto;

import com.example.funeral_collection_system.model.AuthChallengeChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RecoveryCompleteRequest(
        @NotBlank String identifier,
        @NotNull AuthChallengeChannel channel,
        @NotBlank @Pattern(regexp = "\\d{6}") String code,
        @NotBlank @Size(min = 12, max = 128) String newPassword) { }
