package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.dto.PaymentAttemptResponse;
import com.example.funeral_collection_system.dto.PaymentAuditEventResponse;
import com.example.funeral_collection_system.dto.PaymentInitiationRequest;
import com.example.funeral_collection_system.dto.PaymentMethodOption;
import com.example.funeral_collection_system.model.Contribution;
import com.example.funeral_collection_system.model.ContributionStatus;
import com.example.funeral_collection_system.model.Member;
import com.example.funeral_collection_system.model.PaymentAttempt;
import com.example.funeral_collection_system.model.PaymentAttemptStatus;
import com.example.funeral_collection_system.model.PaymentAuditEvent;
import com.example.funeral_collection_system.model.Role;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.ContributionRepository;
import com.example.funeral_collection_system.repository.PaymentAttemptRepository;
import com.example.funeral_collection_system.repository.PaymentAuditEventRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import com.example.funeral_collection_system.service.payment.PaymentProvider;
import com.example.funeral_collection_system.service.payment.PaymentProviderCommand;
import com.example.funeral_collection_system.service.payment.PaymentProviderRegistry;
import com.example.funeral_collection_system.service.payment.PaymentProviderResult;
import com.example.funeral_collection_system.service.payment.HubtelCallbackSignature;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

@Service
public class PaymentService {

    private static final String UNKNOWN_OUTCOME_REASON =
            "The provider response could not be confirmed. Check the payment status before retrying.";

    private final PaymentAttemptRepository attempts;
    private final PaymentAuditEventRepository auditEvents;
    private final ContributionRepository contributions;
    private final UserRepository users;
    private final PaymentProviderRegistry providers;
    private final HubtelCallbackSignature callbackSignature;
    private final TransactionTemplate transactions;

    public PaymentService(PaymentAttemptRepository attempts,
                          PaymentAuditEventRepository auditEvents,
                          ContributionRepository contributions,
                          UserRepository users,
                          PaymentProviderRegistry providers,
                          HubtelCallbackSignature callbackSignature,
                          PlatformTransactionManager transactionManager) {
        this.attempts = attempts;
        this.auditEvents = auditEvents;
        this.contributions = contributions;
        this.users = users;
        this.providers = providers;
        this.callbackSignature = callbackSignature;
        this.transactions = new TransactionTemplate(transactionManager);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER', 'MEMBER')")
    public List<PaymentMethodOption> getEnabledMethods(String currency) {
        currentUser();
        String normalizedCurrency = normalizeCode(currency);
        if (!normalizedCurrency.matches("[A-Z]{3}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A three-letter currency code is required");
        }
        return providers.enabledMethods(normalizedCurrency);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MEMBER')")
    public PaymentAttemptResponse initiate(Integer contributionId,
                                           PaymentInitiationRequest request,
                                           String idempotencyKey) {
        String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
        String providerCode = normalizeCode(request.providerCode());
        String methodCode = normalizeCode(request.methodCode());
        String currency = normalizeCode(request.currency());

        PreparedAttempt prepared;
        try {
            prepared = Objects.requireNonNull(transactions.execute(status -> prepare(
                    contributionId, providerCode, methodCode, currency, normalizedKey)));
        } catch (DataIntegrityViolationException conflict) {
            // A concurrent request with the same idempotency key may have committed first.
            PaymentAttempt existing = attempts.findByIdempotencyKey(normalizedKey)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "The payment attempt could not be created safely"));
            Contribution contribution = requireContribution(contributionId);
            ensureSameRequest(existing, contributionId, providerCode, methodCode, currency,
                    contribution.getAmount());
            return toResponse(existing);
        }

        if (!prepared.newAttempt()) {
            return toResponse(prepared.attempt());
        }

        PaymentProviderResult result;
        try {
            result = prepared.provider().initiate(providerCommand(prepared.attempt()));
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            result = unknownResult();
        } catch (Exception providerFailure) {
            // Provider/network exceptions may mean the payment was accepted remotely.
            // Do not expose exception details or turn the outcome into a confirmed failure.
            result = unknownResult();
        }

        PaymentProviderResult providerResult = result;
        PaymentAttempt updated = Objects.requireNonNull(transactions.execute(status -> recordResult(
                prepared.attempt().getPaymentAttemptId(), providerResult, "INITIATION_RESULT",
                "PROVIDER", providerCode)));
        return toResponse(updated);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER', 'MEMBER')")
    public List<PaymentAttemptResponse> getContributionAttempts(Integer contributionId) {
        User user = currentUser();
        Contribution contribution = requireContribution(contributionId);
        requireVisible(user, contribution);
        return attempts.findAllByContributionIdOrderByCreatedAtDesc(contributionId).stream()
                .map(this::toResponse)
                .toList();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER', 'MEMBER')")
    public PaymentAttemptResponse getAttempt(Integer attemptId) {
        User user = currentUser();
        PaymentAttempt attempt = requireAttempt(attemptId);
        requireVisible(user, requireContribution(attempt.getContributionId()));
        return toResponse(attempt);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER')")
    public List<PaymentAuditEventResponse> getAuditEvents(Integer attemptId) {
        User user = currentUser();
        if (user.getRole() != Role.ADMIN && user.getRole() != Role.TREASURER) {
            throw new AccessDeniedException("Only financial staff may view payment audit events");
        }
        requireAttempt(attemptId);
        return auditEvents.findAllByPaymentAttemptIdOrderByOccurredAtDesc(attemptId).stream()
                .map(this::toAuditResponse)
                .toList();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER', 'MEMBER')")
    public PaymentAttemptResponse refreshStatus(Integer attemptId) {
        User user = currentUser();
        PaymentAttempt attempt = requireAttempt(attemptId);
        requireVisible(user, requireContribution(attempt.getContributionId()));

        PaymentProvider provider = providers.findProvider(attempt.getProviderCode())
                .orElseThrow(() -> providerUnavailable());
        PaymentProviderResult result;
        try {
            result = provider.enquire(providerCommand(attempt));
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            result = unknownResult();
        } catch (Exception providerFailure) {
            result = unknownResult();
        }

        PaymentProviderResult providerResult = result;
        PaymentAttempt updated = Objects.requireNonNull(transactions.execute(status -> recordResult(
                attemptId, providerResult, "STATUS_ENQUIRY", "PROVIDER", attempt.getProviderCode())));
        return toResponse(updated);
    }

    /**
     * Hubtel callbacks are notifications only. A success is applied only after an independent
     * status lookup confirms the same client reference and amount.
     */
    public void handleHubtelCallback(String internalReference, String signature, JsonNode payload) {
        if (!callbackSignature.matches(internalReference, signature)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid payment callback");
        }
        PaymentAttempt attempt = attempts.findByInternalReference(internalReference).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment reference not found"));
        JsonNode data = child(payload, "Data", "data");
        String callbackReference = text(data, "ClientReference", "clientReference");
        BigDecimal callbackAmount = decimal(data, "Amount", "amount");
        String responseCode = text(payload, "ResponseCode", "responseCode");
        if (!internalReference.equals(callbackReference) || callbackAmount == null
                || callbackAmount.compareTo(attempt.getGrossAmount()) != 0
                || responseCode == null || !List.of("0000", "2001").contains(responseCode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Payment callback did not match the stored attempt");
        }

        PaymentProvider provider = providers.findProvider("HUBTEL").orElseThrow(this::providerUnavailable);
        PaymentProviderResult verification;
        try {
            verification = provider.enquire(providerCommand(attempt));
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            verification = unknownResult();
        } catch (Exception providerFailure) {
            verification = unknownResult();
        }

        // Hubtel's status API uses Unpaid for pending, failed, and expired attempts. A matching
        // final failure callback can distinguish a failure, but never a success; paid status must
        // still come from the status API above.
        if ("2001".equals(responseCode) && verification.status() == PaymentAttemptStatus.PENDING) {
            verification = new PaymentProviderResult(PaymentAttemptStatus.FAILED,
                    null, "2001", verification.feeAmount(), verification.netSettlementAmount(),
                    "Hubtel confirmed that this payment attempt failed.");
        }

        PaymentProviderResult finalResult = verification;
        Objects.requireNonNull(transactions.execute(status -> recordResult(attempt.getPaymentAttemptId(),
                finalResult, "CALLBACK_VERIFIED", "PROVIDER", "HUBTEL")));
    }

    private PreparedAttempt prepare(Integer contributionId, String providerCode, String methodCode,
                                    String currency, String idempotencyKey) {
        User user = currentUser();
        Contribution contribution = contributions.findByIdForUpdate(contributionId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Contribution not found"));
        requireVisible(user, contribution);

        PaymentAttempt existing = attempts.findByIdempotencyKey(idempotencyKey).orElse(null);
        if (existing != null) {
            ensureSameRequest(existing, contributionId, providerCode, methodCode, currency,
                    contribution.getAmount());
            return new PreparedAttempt(existing, null, false);
        }

        PaymentProvider provider = providers.findProvider(providerCode).orElseThrow(() -> providerUnavailable());
        if (providers.findMethod(providerCode, methodCode, currency).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "That payment method is not enabled for the selected currency");
        }
        if (contribution.getAmount() == null || contribution.getAmount().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The contribution amount is invalid");
        }
        ContributionStatus contributionStatus = contribution.getPaymentStatus();
        if (contributionStatus != ContributionStatus.INITIATED
                && contributionStatus != ContributionStatus.FAILED
                && contributionStatus != ContributionStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only an initiated or confirmed unsuccessful contribution can start a new payment attempt");
        }

        PaymentAttempt attempt = new PaymentAttempt();
        attempt.setContributionId(contributionId);
        // Hubtel accepts alphanumeric client references up to 32 characters.
        attempt.setInternalReference(UUID.randomUUID().toString().replace("-", ""));
        attempt.setIdempotencyKey(idempotencyKey);
        attempt.setProviderCode(providerCode);
        attempt.setPaymentMethod(methodCode);
        attempt.setCurrency(currency);
        attempt.setGrossAmount(contribution.getAmount());
        attempt.setStatus(PaymentAttemptStatus.INITIATED);
        attempt = attempts.saveAndFlush(attempt);

        contribution.setPaymentStatus(ContributionStatus.PENDING_PAYMENT);
        contribution.setPaymentMethod(methodCode);
        contributions.save(contribution);

        writeAudit(attempt, "ATTEMPT_CREATED", null, PaymentAttemptStatus.INITIATED,
                "USER", user.getUsername(), null);
        return new PreparedAttempt(attempt, provider, true);
    }

    private PaymentAttempt recordResult(Integer attemptId, PaymentProviderResult result,
                                        String eventType, String actorType, String actorId) {
        PaymentAttempt attempt = requireAttempt(attemptId);
        PaymentAttemptStatus previous = attempt.getStatus();
        PaymentAttemptStatus requestedStatus = safeResultStatus(result);
        if (result != null && (!validFee(attempt, result.feeAmount())
                || !validNetSettlement(attempt, result.netSettlementAmount()))) {
            requestedStatus = PaymentAttemptStatus.UNKNOWN;
            result = unknownResult();
        }
        boolean acceptedTransition = canTransition(previous, requestedStatus);

        if (acceptedTransition) {
            attempt.setStatus(requestedStatus);
            if (result != null) {
                String providerReference = safeText(result.providerReference(), 120);
                String providerStatusCode = safeText(result.providerStatusCode(), 100);
                if (providerReference != null) {
                    attempt.setProviderReference(providerReference);
                }
                if (providerStatusCode != null) {
                    attempt.setProviderStatusCode(providerStatusCode);
                }
                if (result.feeAmount() != null) {
                    attempt.setFeeAmount(result.feeAmount());
                }
                if (result.netSettlementAmount() != null) {
                    attempt.setNetSettlementAmount(result.netSettlementAmount());
                }
                if (result.safeFailureReason() != null || requestedStatus == PaymentAttemptStatus.SUCCESSFUL) {
                    attempt.setSafeFailureReason(safeText(result.safeFailureReason(), 500));
                }
            }
            if (requestedStatus != PaymentAttemptStatus.UNKNOWN) {
                attempt.setLastVerifiedAt(LocalDateTime.now(ZoneOffset.UTC));
            }
            if (isTerminal(requestedStatus)) {
                attempt.setCompletedAt(LocalDateTime.now(ZoneOffset.UTC));
            }
        }

        PaymentAttempt saved = attempts.saveAndFlush(attempt);
        if (acceptedTransition) {
            updateContributionStatus(saved);
        }
        String reason = acceptedTransition
                ? (requestedStatus == PaymentAttemptStatus.UNKNOWN ? UNKNOWN_OUTCOME_REASON : safeText(result == null ? null : result.safeFailureReason(), 500))
                : "A provider status conflicted with an already established terminal outcome and needs review.";
        writeAudit(saved, acceptedTransition ? eventType : "PROVIDER_STATE_CONFLICT",
                previous, saved.getStatus(), actorType, actorId, reason);
        return saved;
    }

    private void updateContributionStatus(PaymentAttempt attempt) {
        Contribution contribution = requireContribution(attempt.getContributionId());
        ContributionStatus contributionStatus = switch (attempt.getStatus()) {
            case SUCCESSFUL -> ContributionStatus.SUCCESSFUL;
            case FAILED -> ContributionStatus.FAILED;
            case CANCELLED -> ContributionStatus.CANCELLED;
            case INITIATED, PENDING, UNKNOWN -> ContributionStatus.PENDING_PAYMENT;
        };
        contribution.setPaymentStatus(contributionStatus);
        contributions.save(contribution);
    }

    private void writeAudit(PaymentAttempt attempt, String eventType, PaymentAttemptStatus previous,
                            PaymentAttemptStatus current, String actorType, String actorId, String safeReason) {
        PaymentAuditEvent event = new PaymentAuditEvent();
        event.setPaymentAttemptId(attempt.getPaymentAttemptId());
        event.setEventType(eventType);
        event.setPreviousStatus(previous == null ? null : previous.name());
        event.setNewStatus(current == null ? null : current.name());
        event.setActorType(actorType);
        event.setActorId(safeText(actorId, 191));
        event.setSafeReason(safeText(safeReason, 500));
        auditEvents.save(event);
    }

    private PaymentAttempt requireAttempt(Integer attemptId) {
        return attempts.findById(attemptId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment attempt not found"));
    }

    private Contribution requireContribution(Integer contributionId) {
        return contributions.findById(contributionId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Contribution not found"));
    }

    private void requireVisible(User user, Contribution contribution) {
        if (user.getRole() == Role.MEMBER
                && (user.getMember() == null || !Objects.equals(
                contribution.getMemberId(), user.getMember().getMemberId()))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment record not found");
        }
    }

    private User currentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Authentication is required");
        }
        User user = users.findByUsername(authentication.getName());
        if (user == null || !user.isEnabled()) {
            throw new AccessDeniedException("Account is not active");
        }
        if (user.getRole() == Role.MEMBER) {
            Member member = user.getMember();
            if (member == null || member.getStatus() == null
                    || !"ACTIVE".equalsIgnoreCase(member.getStatus().trim())) {
                throw new AccessDeniedException("Member account is not active");
            }
        }
        return user;
    }

    private PaymentProviderCommand providerCommand(PaymentAttempt attempt) {
        return new PaymentProviderCommand(attempt.getPaymentAttemptId(), attempt.getInternalReference(), attempt.getProviderReference(),
                attempt.getContributionId(), attempt.getGrossAmount(), attempt.getCurrency(),
                attempt.getPaymentMethod());
    }

    private PaymentAttemptResponse toResponse(PaymentAttempt attempt) {
        String checkoutUrl = providers.findProvider(attempt.getProviderCode())
                .map(provider -> provider.checkoutUrlFor(attempt.getProviderReference()))
                .orElse(null);
        return new PaymentAttemptResponse(attempt.getPaymentAttemptId(), attempt.getContributionId(),
                attempt.getInternalReference(), attempt.getProviderCode(), attempt.getPaymentMethod(),
                attempt.getCurrency(), attempt.getGrossAmount(), attempt.getFeeAmount(),
                attempt.getNetSettlementAmount(), attempt.getStatus(), attempt.getProviderReference(),
                attempt.getProviderStatusCode(), attempt.getSafeFailureReason(), attempt.getCreatedAt(),
                attempt.getUpdatedAt(), attempt.getLastVerifiedAt(), attempt.getCompletedAt(), checkoutUrl);
    }

    private JsonNode child(JsonNode node, String... names) {
        if (node == null) return null;
        for (String name : names) if (node.has(name)) return node.get(name);
        return null;
    }

    private String text(JsonNode node, String... names) {
        JsonNode value = child(node, names);
        return value == null || value.isNull() ? null : value.asText();
    }

    private BigDecimal decimal(JsonNode node, String... names) {
        JsonNode value = child(node, names);
        return value == null || value.isNull() || !value.isNumber() ? null : value.decimalValue();
    }

    private PaymentAuditEventResponse toAuditResponse(PaymentAuditEvent event) {
        return new PaymentAuditEventResponse(event.getPaymentAuditEventId(), event.getEventType(),
                event.getPreviousStatus(), event.getNewStatus(), event.getActorType(), event.getActorId(),
                event.getSafeReason(), event.getOccurredAt());
    }

    private PaymentAttemptStatus safeResultStatus(PaymentProviderResult result) {
        if (result == null || result.status() == null || result.status() == PaymentAttemptStatus.INITIATED) {
            return PaymentAttemptStatus.UNKNOWN;
        }
        return result.status();
    }

    private boolean canTransition(PaymentAttemptStatus previous, PaymentAttemptStatus next) {
        if (previous == next) return true;
        return previous == PaymentAttemptStatus.INITIATED
                || previous == PaymentAttemptStatus.PENDING
                || previous == PaymentAttemptStatus.UNKNOWN;
    }

    private boolean isTerminal(PaymentAttemptStatus status) {
        return status == PaymentAttemptStatus.SUCCESSFUL
                || status == PaymentAttemptStatus.FAILED
                || status == PaymentAttemptStatus.CANCELLED;
    }

    private PaymentProviderResult unknownResult() {
        return new PaymentProviderResult(PaymentAttemptStatus.UNKNOWN, null, null,
                null, null, UNKNOWN_OUTCOME_REASON);
    }

    private RuntimeException providerUnavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "No payment provider is enabled for this method yet");
    }

    private void ensureSameRequest(PaymentAttempt existing, Integer contributionId,
                                   String providerCode, String methodCode, String currency,
                                   BigDecimal amount) {
        boolean same = Objects.equals(existing.getContributionId(), contributionId)
                && existing.getProviderCode().equals(providerCode)
                && existing.getPaymentMethod().equals(methodCode)
                && existing.getCurrency().equals(currency)
                && amount != null && existing.getGrossAmount().compareTo(amount) == 0;
        if (!same) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The idempotency key was already used for a different payment request");
        }
    }

    private String normalizeIdempotencyKey(String key) {
        String normalized = key == null ? "" : key.trim();
        if (normalized.length() < 8 || normalized.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Idempotency-Key must contain between 8 and 128 characters");
        }
        return normalized;
    }

    private String normalizeCode(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private boolean validFee(PaymentAttempt attempt, BigDecimal value) {
        return value == null || (value.signum() >= 0 && value.compareTo(attempt.getGrossAmount()) <= 0);
    }

    private boolean validNetSettlement(PaymentAttempt attempt, BigDecimal value) {
        return value == null || (value.signum() >= 0 && value.compareTo(attempt.getGrossAmount()) <= 0);
    }

    private String safeText(String value, int maxLength) {
        if (value == null || value.isBlank()) return null;
        String safe = value.replaceAll("[\\p{Cntrl}&&[^\\r\\n\\t]]", " ").trim();
        return safe.length() <= maxLength ? safe : safe.substring(0, maxLength);
    }

    private record PreparedAttempt(PaymentAttempt attempt, PaymentProvider provider, boolean newAttempt) { }
}
