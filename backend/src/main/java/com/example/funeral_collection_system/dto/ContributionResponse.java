package com.example.funeral_collection_system.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import com.example.funeral_collection_system.model.ContributionStatus;

public record ContributionResponse(
        Integer contributionId,
        Integer memberId,
        MemberNameResponse member,
        BigDecimal amount,
        LocalDate paymentDate,
        String paymentMethod,
        ContributionStatus paymentStatus,
        BigDecimal refundedAmount) {
}
