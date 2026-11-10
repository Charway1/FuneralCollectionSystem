package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.FundCollection;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FundCollectionRepository extends JpaRepository<FundCollection, Integer> {
}