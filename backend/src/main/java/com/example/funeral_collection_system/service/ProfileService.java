package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.dto.ProfileUpdateRequest;
import com.example.funeral_collection_system.dto.UserResponse;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

@Service
@Transactional
public class ProfileService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AccountAuditService auditService;

    public ProfileService(UserRepository users, PasswordEncoder passwordEncoder, AccountAuditService auditService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    public UserResponse getCurrentProfile() {
        return toResponse(currentUser());
    }

    public UserResponse updateCurrentProfile(ProfileUpdateRequest request) {
        User user = currentUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Current password is incorrect");
        }
        String fullName = request.fullName().trim().replaceAll("\\s+", " ");
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String phone = normalizePhone(request.phone());
        if (!phone.matches("\\+[1-9]\\d{7,14}")) {
            throw new IllegalArgumentException("Phone number must include a country code, such as +233...");
        }
        if (users.existsByEmailIgnoreCaseAndUserIdNot(email, user.getUserId())
                || users.existsByPhoneAndUserIdNot(phone, user.getUserId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email address or phone number is already in use");
        }
        boolean contactChanged = !email.equals(user.getEmail()) || !phone.equals(user.getPhone());
        user.setFullName(fullName);
        if (!email.equals(user.getEmail())) {
            user.setEmail(email);
            user.setEmailVerified(false);
        }
        if (!phone.equals(user.getPhone())) {
            user.setPhone(phone);
            user.setPhoneVerified(false);
        }
        User saved = users.save(user);
        auditService.record(saved, contactChanged ? "PROFILE_CONTACT_CHANGED" : "PROFILE_UPDATED");
        return toResponse(saved);
    }

    private User currentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = users.findByUsername(username);
        if (user == null || !user.isEnabled()) throw new AccessDeniedException("Account is not active");
        return user;
    }

    private String normalizePhone(String phone) {
        String value = phone.trim().replaceAll("[\\s()-]", "");
        if (value.matches("0\\d{9}")) return "+233" + value.substring(1);
        if (value.matches("233\\d{9}")) return "+" + value;
        return value;
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(user.getUserId(), user.getUsername(), user.getRole(),
                user.getMember() == null ? null : user.getMember().getMemberId(), user.isEnabled(),
                user.getFullName(), user.getEmail(), user.getPhone(), user.isEmailVerified(), user.isPhoneVerified());
    }
}
