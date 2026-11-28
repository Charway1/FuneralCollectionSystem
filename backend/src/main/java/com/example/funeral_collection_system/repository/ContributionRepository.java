package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.Contribution;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ContributionRepository extends JpaRepository<Contribution, Integer> {
    java.util.List<Contribution> findAllByMemberId(Integer memberId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select contribution from Contribution contribution where contribution.contributionId = :id")
    Optional<Contribution> findByIdForUpdate(@Param("id") Integer id);
}
