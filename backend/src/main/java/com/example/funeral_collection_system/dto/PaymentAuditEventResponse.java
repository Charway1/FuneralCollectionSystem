package com.example.funeral_collection_system.dto;

import java.time.LocalDateTime;

public record PaymentAuditEventResponse(
        Integer paymentAuditEventId,
        String eventType,
        String previousStatus,
        String newStatus,
        String actorType,
        String actorId,
        String safeReason,
        LocalDateTime occurredAt) {
}
