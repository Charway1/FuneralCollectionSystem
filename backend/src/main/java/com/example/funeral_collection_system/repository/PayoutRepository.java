package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.Payout;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PayoutRepository
        extends JpaRepository<Payout, Integer> {
}