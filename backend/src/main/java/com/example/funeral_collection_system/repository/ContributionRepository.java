package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.Contribution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ContributionRepository extends JpaRepository<Contribution, Integer> {
    java.util.List<Contribution> findAllByMemberId(Integer memberId);
}
