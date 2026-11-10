package com.example.funeral_collection_system.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PayoutResponse(
        Integer payoutId,
        Integer funeralId,
        String deceasedName,
        BigDecimal amount,
        String recipientName,
        LocalDate payoutDate) {
}
