package com.example.funeral_collection_system.dto;

import com.example.funeral_collection_system.model.AuthChallengeChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record VerifyContactRequest(
        @NotNull AuthChallengeChannel channel,
        @NotBlank @Pattern(regexp = "\\d{6}") String code) { }
