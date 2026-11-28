package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.PaymentAuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentAuditEventRepository extends JpaRepository<PaymentAuditEvent, Integer> {
    List<PaymentAuditEvent> findAllByPaymentAttemptIdOrderByOccurredAtDesc(Integer paymentAttemptId);
}
