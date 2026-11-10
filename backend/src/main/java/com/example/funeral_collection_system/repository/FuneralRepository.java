package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.Funeral;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FuneralRepository extends JpaRepository<Funeral, Integer> {
}