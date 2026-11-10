package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.*;
import com.example.funeral_collection_system.repository.AccountAuditEventRepository;
import com.example.funeral_collection_system.repository.AuthChallengeRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AuthFlowServiceTest {
    private final AuthChallengeRepository challenges = mock(AuthChallengeRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final VerificationDeliveryService delivery = mock(VerificationDeliveryService.class);
    private final AccountAuditEventRepository auditRepository = mock(AccountAuditEventRepository.class);
    private final AuthFlowService service = new AuthFlowService(challenges, users, encoder, delivery,
            new AccountAuditService(auditRepository));

    @AfterEach
    void clearAuthentication() { SecurityContextHolder.clearContext(); }

    @Test
    void recoveryRequestDoesNotRevealWhetherAnAccountExists() {
        when(users.findByEmailIgnoreCase("missing@example.test")).thenReturn(null);
        String result = service.requestPasswordRecovery("missing@example.test", AuthChallengeChannel.EMAIL);
        assertEquals("If the account and verified contact details match, a recovery code will be sent.", result);
        verifyNoInteractions(delivery);
    }

    @Test
    void recoverySendsCodeOnlyToVerifiedContactAndStoresHash() {
        User user = user();
        user.setEmailVerified(true);
        when(users.findByEmailIgnoreCase("member@example.test")).thenReturn(user);
        when(challenges.countByUser_UserIdAndPurposeAndChannelAndCreatedAtAfter(
                eq(7), eq(AuthChallengePurpose.PASSWORD_RECOVERY), eq(AuthChallengeChannel.EMAIL), any(Instant.class)))
                .thenReturn(0L);
        when(challenges.findAllByUser_UserIdAndPurposeAndChannelAndConsumedAtIsNull(
                7, AuthChallengePurpose.PASSWORD_RECOVERY, AuthChallengeChannel.EMAIL)).thenReturn(List.of());
        when(encoder.encode(any(CharSequence.class))).thenReturn("one-way-code-hash");
        when(challenges.save(any(AuthChallenge.class))).thenAnswer(invocation -> invocation.getArgument(0));

        String result = service.requestPasswordRecovery("MEMBER@example.test", AuthChallengeChannel.EMAIL);

        assertTrue(result.startsWith("If the account"));
        verify(delivery).send(eq(AuthChallengeChannel.EMAIL), eq("member@example.test"), matches("\\d{6}"), eq(true));
        verify(challenges).save(argThat(challenge -> challenge.getCodeHash().equals("one-way-code-hash")));
    }

    @Test
    void verifiedContactFlowConsumesCodeAndMarksContactVerified() {
        User user = user();
        setAuthenticatedUser(user.getUsername());
        AuthChallenge challenge = new AuthChallenge(user, AuthChallengePurpose.CONTACT_VERIFICATION,
                AuthChallengeChannel.PHONE, "stored-hash", Instant.now(), Instant.now().plusSeconds(600));
        when(users.findByUsername(user.getUsername())).thenReturn(user);
        when(challenges.findFirstByUser_UserIdAndPurposeAndChannelAndConsumedAtIsNullOrderByCreatedAtDesc(
                7, AuthChallengePurpose.CONTACT_VERIFICATION, AuthChallengeChannel.PHONE))
                .thenReturn(Optional.of(challenge));
        when(encoder.matches("123456", "stored-hash")).thenReturn(true);
        when(users.save(user)).thenReturn(user);
        when(challenges.save(challenge)).thenReturn(challenge);
        when(auditRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals("Contact verified.", service.verifyContact(AuthChallengeChannel.PHONE, "123456"));
        assertTrue(user.isPhoneVerified());
        assertNotNull(challenge.getConsumedAt());
    }

    private User user() {
        User user = new User();
        user.setUserId(7);
        user.setUsername("member");
        user.setRole(Role.TREASURER);
        user.setEnabled(true);
        user.setEmail("member@example.test");
        user.setPhone("+233240000007");
        return user;
    }

    private void setAuthenticatedUser(String username) {
        var authentication = new UsernamePasswordAuthenticationToken(username, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
