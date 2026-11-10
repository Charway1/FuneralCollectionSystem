package com.example.funeral_collection_system.dto;

import com.example.funeral_collection_system.model.Role;

public record UserResponse(Integer userId, String username, Role role, Integer memberId, boolean enabled,
                           String fullName, String email, String phone,
                           boolean emailVerified, boolean phoneVerified) {
}
