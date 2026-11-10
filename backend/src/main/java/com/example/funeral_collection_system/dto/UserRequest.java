package com.example.funeral_collection_system.dto;

import com.example.funeral_collection_system.model.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserRequest(
        @NotBlank String username,
        @Size(min = 12, max = 128) String password,
        @NotNull Role role,
        Integer memberId,
        @NotBlank String fullName,
        @NotBlank @Email String email,
        @NotBlank @Pattern(regexp = "^\\+?[0-9 ()-]{8,20}$") String phone) {
}
