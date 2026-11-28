package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.dto.PaymentAttemptResponse;
import com.example.funeral_collection_system.dto.PaymentAuditEventResponse;
import com.example.funeral_collection_system.dto.PaymentInitiationRequest;
import com.example.funeral_collection_system.dto.PaymentMethodOption;
import com.example.funeral_collection_system.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/payments/methods")
    public List<PaymentMethodOption> getEnabledMethods(@RequestParam String currency) {
        return paymentService.getEnabledMethods(currency);
    }

    @PostMapping("/contributions/{contributionId}/payment-attempts")
    public PaymentAttemptResponse initiate(
            @PathVariable Integer contributionId,
            @Valid @RequestBody PaymentInitiationRequest request,
            @RequestHeader("Idempotency-Key") String idempotencyKey) {
        return paymentService.initiate(contributionId, request, idempotencyKey);
    }

    @GetMapping("/payments/contributions/{contributionId}/attempts")
    public List<PaymentAttemptResponse> getContributionAttempts(@PathVariable Integer contributionId) {
        return paymentService.getContributionAttempts(contributionId);
    }

    @GetMapping("/payments/attempts/{attemptId}")
    public PaymentAttemptResponse getAttempt(@PathVariable Integer attemptId) {
        return paymentService.getAttempt(attemptId);
    }

    @PostMapping("/payments/attempts/{attemptId}/refresh")
    public PaymentAttemptResponse refreshStatus(@PathVariable Integer attemptId) {
        return paymentService.refreshStatus(attemptId);
    }

    @PostMapping("/payments/callbacks/hubtel/{internalReference}/{signature}")
    public String hubtelCallback(@PathVariable String internalReference,
                                 @PathVariable String signature,
                                 @RequestBody JsonNode payload) {
        paymentService.handleHubtelCallback(internalReference, signature, payload);
        return "received";
    }

    @GetMapping("/payments/attempts/{attemptId}/audit")
    public List<PaymentAuditEventResponse> getAuditEvents(@PathVariable Integer attemptId) {
        return paymentService.getAuditEvents(attemptId);
    }
}
