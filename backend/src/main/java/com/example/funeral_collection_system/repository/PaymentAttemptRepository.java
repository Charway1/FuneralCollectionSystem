package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.PaymentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt, Integer> {
    Optional<PaymentAttempt> findByIdempotencyKey(String idempotencyKey);

    Optional<PaymentAttempt> findByInternalReference(String internalReference);

    boolean existsByContributionId(Integer contributionId);

    List<PaymentAttempt> findAllByContributionIdOrderByCreatedAtDesc(Integer contributionId);
}
