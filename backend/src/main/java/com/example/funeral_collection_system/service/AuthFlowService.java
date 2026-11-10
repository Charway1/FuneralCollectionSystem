package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.*;
import com.example.funeral_collection_system.repository.AuthChallengeRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;

@Service
public class AuthFlowService {
    private static final String GENERIC_RECOVERY_MESSAGE =
            "If the account and verified contact details match, a recovery code will be sent.";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthChallengeRepository challengeRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final VerificationDeliveryService deliveryService;
    private final AccountAuditService auditService;

    public AuthFlowService(AuthChallengeRepository challengeRepository, UserRepository userRepository,
                          PasswordEncoder passwordEncoder, VerificationDeliveryService deliveryService,
                          AccountAuditService auditService) {
        this.challengeRepository = challengeRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.deliveryService = deliveryService;
        this.auditService = auditService;
    }

    @Transactional
    public String requestContactVerification(AuthChallengeChannel channel) {
        User user = currentUser();
        String destination = contactValue(user, channel);
        if (destination == null || destination.isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Add this contact detail to your profile first");
        }
        issue(user, AuthChallengePurpose.CONTACT_VERIFICATION, channel, destination);
        return "A verification code has been sent to the selected contact.";
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public String verifyContact(AuthChallengeChannel channel, String code) {
        User user = currentUser();
        AuthChallenge challenge = activeChallenge(user, AuthChallengePurpose.CONTACT_VERIFICATION, channel);
        validateChallenge(challenge, code);
        challenge.setConsumedAt(Instant.now());
        if (channel == AuthChallengeChannel.EMAIL) user.setEmailVerified(true);
        else user.setPhoneVerified(true);
        userRepository.save(user);
        challengeRepository.save(challenge);
        auditService.record(user, channel == AuthChallengeChannel.EMAIL ? "EMAIL_VERIFIED" : "PHONE_VERIFIED");
        return "Contact verified.";
    }

    @Transactional
    public String requestPasswordRecovery(String identifier, AuthChallengeChannel channel) {
        String normalized = normalizeIdentifier(identifier, channel);
        User user = findUser(normalized, channel).orElse(null);
        if (user == null || !user.isEnabled() || !isMemberActive(user) || !isContactVerified(user, channel)) {
            return GENERIC_RECOVERY_MESSAGE;
        }
        Instant hourAgo = Instant.now().minus(Duration.ofHours(1));
        if (challengeRepository.countByUser_UserIdAndPurposeAndChannelAndCreatedAtAfter(
                user.getUserId(), AuthChallengePurpose.PASSWORD_RECOVERY, channel, hourAgo) >= 3) {
            return GENERIC_RECOVERY_MESSAGE;
        }
        try {
            issue(user, AuthChallengePurpose.PASSWORD_RECOVERY, channel, contactValue(user, channel));
        } catch (ResponseStatusException ignored) {
            // Keep account existence, rate limits, and provider availability out of the public response.
        }
        return GENERIC_RECOVERY_MESSAGE;
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public void completePasswordRecovery(String identifier, AuthChallengeChannel channel, String code, String newPassword) {
        String normalized = normalizeIdentifier(identifier, channel);
        User user = findUser(normalized, channel)
                .orElseThrow(this::invalidChallenge);
        if (!user.isEnabled() || !isMemberActive(user) || !isContactVerified(user, channel)) {
            throw invalidChallenge();
        }
        AuthChallenge challenge = activeChallenge(user, AuthChallengePurpose.PASSWORD_RECOVERY, channel);
        validateChallenge(challenge, code);
        challenge.setConsumedAt(Instant.now());
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        challengeRepository.save(challenge);
        auditService.record(user, "PASSWORD_RECOVERED");
    }

    private void issue(User user, AuthChallengePurpose purpose, AuthChallengeChannel channel, String destination) {
        Instant now = Instant.now();
        if (challengeRepository.countByUser_UserIdAndPurposeAndChannelAndCreatedAtAfter(
                user.getUserId(), purpose, channel, now.minus(Duration.ofMinutes(1))) > 0) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait before requesting another code");
        }
        challengeRepository.findAllByUser_UserIdAndPurposeAndChannelAndConsumedAtIsNull(
                user.getUserId(), purpose, channel).forEach(challenge -> challenge.setConsumedAt(now));
        String code = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        AuthChallenge challenge = new AuthChallenge(user, purpose, channel, passwordEncoder.encode(code),
                now, now.plus(Duration.ofMinutes(10)));
        challengeRepository.save(challenge);
        try {
            deliveryService.send(channel, destination, code, purpose == AuthChallengePurpose.PASSWORD_RECOVERY);
        } catch (RuntimeException deliveryError) {
            challenge.setConsumedAt(now);
            challengeRepository.save(challenge);
            throw deliveryError;
        }
    }

    private AuthChallenge activeChallenge(User user, AuthChallengePurpose purpose, AuthChallengeChannel channel) {
        AuthChallenge challenge = challengeRepository
                .findFirstByUser_UserIdAndPurposeAndChannelAndConsumedAtIsNullOrderByCreatedAtDesc(
                        user.getUserId(), purpose, channel)
                .orElseThrow(this::invalidChallenge);
        if (!challenge.getExpiresAt().isAfter(Instant.now()) || challenge.getAttempts() >= 5) {
            challenge.setConsumedAt(Instant.now());
            challengeRepository.save(challenge);
            throw invalidChallenge();
        }
        return challenge;
    }

    private void validateChallenge(AuthChallenge challenge, String code) {
        challenge.incrementAttempts();
        if (!passwordEncoder.matches(code, challenge.getCodeHash())) {
            challengeRepository.save(challenge);
            throw invalidChallenge();
        }
        if (!challenge.getExpiresAt().isAfter(Instant.now())) {
            challenge.setConsumedAt(Instant.now());
            challengeRepository.save(challenge);
            throw invalidChallenge();
        }
    }

    private Optional<User> findUser(String identifier, AuthChallengeChannel channel) {
        return Optional.ofNullable(channel == AuthChallengeChannel.EMAIL
                ? userRepository.findByEmailIgnoreCase(identifier)
                : userRepository.findByPhone(identifier));
    }

    private String normalizeIdentifier(String identifier, AuthChallengeChannel channel) {
        String clean = identifier == null ? "" : identifier.trim();
        return channel == AuthChallengeChannel.EMAIL ? clean.toLowerCase(Locale.ROOT) : normalizePhone(clean);
    }

    private String normalizePhone(String phone) {
        String value = phone.replaceAll("[\\s()-]", "");
        if (value.matches("0\\d{9}")) return "+233" + value.substring(1);
        if (value.matches("233\\d{9}")) return "+" + value;
        return value;
    }

    private String contactValue(User user, AuthChallengeChannel channel) {
        return channel == AuthChallengeChannel.EMAIL ? user.getEmail() : user.getPhone();
    }

    private boolean isContactVerified(User user, AuthChallengeChannel channel) {
        return channel == AuthChallengeChannel.EMAIL ? user.isEmailVerified() : user.isPhoneVerified();
    }

    private User currentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username);
        if (user == null || !user.isEnabled() || !isMemberActive(user)) {
            throw new AccessDeniedException("Account is not active");
        }
        return user;
    }

    private boolean isMemberActive(User user) {
        return user.getRole() != Role.MEMBER || (user.getMember() != null
                && "ACTIVE".equalsIgnoreCase(String.valueOf(user.getMember().getStatus()).trim()));
    }

    private ResponseStatusException invalidChallenge() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "The code is invalid or expired");
    }
}
