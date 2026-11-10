package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.model.Member;
import com.example.funeral_collection_system.dto.UserRequest;
import com.example.funeral_collection_system.dto.UserResponse;
import com.example.funeral_collection_system.dto.AccountAuditResponse;
import com.example.funeral_collection_system.repository.AccountAuditEventRepository;
import com.example.funeral_collection_system.repository.MemberRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
@PreAuthorize("hasRole('ADMIN')")
public class UserService {

    private final UserRepository repository;
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final AccountAuditService auditService;
    private final AccountAuditEventRepository auditRepository;

    public UserService(UserRepository repository, MemberRepository memberRepository, PasswordEncoder passwordEncoder,
                       AccountAuditService auditService, AccountAuditEventRepository auditRepository) {
        this.repository = repository;
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.auditRepository = auditRepository;
    }

    public List<UserResponse> getAllUsers() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public Optional<UserResponse> getUserById(Integer id) {
        return repository.findById(id).map(this::toResponse);
    }

    public List<AccountAuditResponse> getAuditHistory(Integer id) {
        return auditRepository.findBySubjectUserIdOrderByHappenedAtDesc(id).stream()
                .map(event -> new AccountAuditResponse(event.getActorUsername(), event.getSubjectUserId(),
                        event.getSubjectUsername(), event.getAction(), event.getHappenedAt()))
                .toList();
    }

    public UserResponse saveUser(UserRequest request) {
        if (request.password() == null || request.password().isBlank()) {
            throw new IllegalArgumentException("Password is required for a new account");
        }
        User user = new User();
        user.setUsername(request.username().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        applyDetails(user, request);
        setProfile(user, request);
        User saved = repository.save(user);
        auditService.record(saved, "ACCOUNT_CREATED");
        return toResponse(saved);
    }

    public UserResponse updateUser(Integer id, UserRequest request) {
        User user = repository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        com.example.funeral_collection_system.model.Role previousRole = user.getRole();
        Integer previousMemberId = user.getMember() == null ? null : user.getMember().getMemberId();
        String previousEmail = user.getEmail();
        String previousPhone = user.getPhone();
        boolean passwordChanged = request.password() != null && !request.password().isBlank();
        if (user.isEnabled() && user.getRole() == com.example.funeral_collection_system.model.Role.ADMIN
                && request.role() != com.example.funeral_collection_system.model.Role.ADMIN) {
            ensureNotLastActiveAdmin(user.getUserId());
        }
        user.setUsername(request.username().trim());
        if (passwordChanged) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        applyDetails(user, request);
        setProfile(user, request);
        Integer nextMemberId = user.getMember() == null ? null : user.getMember().getMemberId();
        if (passwordChanged || previousRole != user.getRole()
                || !java.util.Objects.equals(previousMemberId, nextMemberId)
                || !java.util.Objects.equals(previousEmail, user.getEmail())
                || !java.util.Objects.equals(previousPhone, user.getPhone())) {
            user.setTokenVersion(user.getTokenVersion() + 1);
        }
        User saved = repository.save(user);
        auditService.record(saved, "ACCOUNT_UPDATED");
        return toResponse(saved);
    }

    private void applyDetails(User user, UserRequest request) {
        String username = request.username().trim();
        if (repository.existsByUsername(username) && (user.getUserId() == null
                || !repository.findByUsername(username).getUserId().equals(user.getUserId()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is already in use");
        }
        user.setRole(request.role());
        Member member = request.memberId() == null ? null : memberRepository.findById(request.memberId())
                .orElseThrow(() -> new RuntimeException("Member not found"));
        if (request.role() == com.example.funeral_collection_system.model.Role.MEMBER && member == null) {
            throw new IllegalArgumentException("A member account must be linked to a member record");
        }
        user.setMember(member);
    }

    private void setProfile(User user, UserRequest request) {
        String fullName = request.fullName().trim().replaceAll("\\s+", " ");
        String email = request.email().trim().toLowerCase(java.util.Locale.ROOT);
        String phone = normalizePhone(request.phone());
        boolean duplicateEmail = user.getUserId() == null
                ? repository.existsByEmailIgnoreCase(email)
                : repository.existsByEmailIgnoreCaseAndUserIdNot(email, user.getUserId());
        boolean duplicatePhone = user.getUserId() == null
                ? repository.existsByPhone(phone)
                : repository.existsByPhoneAndUserIdNot(phone, user.getUserId());
        if (duplicateEmail || duplicatePhone) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email address or phone number is already in use");
        }
        if (!phone.matches("\\+[1-9]\\d{7,14}")) {
            throw new IllegalArgumentException("Phone number must include a country code, such as +233...");
        }
        boolean emailChanged = !java.util.Objects.equals(user.getEmail(), email);
        boolean phoneChanged = !java.util.Objects.equals(user.getPhone(), phone);
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        if (emailChanged) user.setEmailVerified(false);
        if (phoneChanged) user.setPhoneVerified(false);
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

    public UserResponse setEnabled(Integer id, boolean enabled) {
        User user = repository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        if (user.isEnabled() == enabled) {
            return toResponse(user);
        }
        if (!enabled && user.getRole() == com.example.funeral_collection_system.model.Role.ADMIN) {
            ensureNotLastActiveAdmin(user.getUserId());
        }
        user.setEnabled(enabled);
        user.setTokenVersion(user.getTokenVersion() + 1);
        User saved = repository.save(user);
        auditService.record(saved, enabled ? "ACCOUNT_REACTIVATED" : "ACCOUNT_SUSPENDED");
        return toResponse(saved);
    }

    private void ensureNotLastActiveAdmin(Integer changingUserId) {
        List<User> activeAdmins = repository.lockEnabledUsersByRole(com.example.funeral_collection_system.model.Role.ADMIN);
        long remaining = activeAdmins.stream().filter(admin -> !admin.getUserId().equals(changingUserId)).count();
        if (remaining == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The last active administrator cannot be disabled or demoted");
        }
    }
}
