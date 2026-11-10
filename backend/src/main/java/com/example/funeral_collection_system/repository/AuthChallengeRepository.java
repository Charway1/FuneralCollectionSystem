package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.AuthChallenge;
import com.example.funeral_collection_system.model.AuthChallengeChannel;
import com.example.funeral_collection_system.model.AuthChallengePurpose;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface AuthChallengeRepository extends JpaRepository<AuthChallenge, Long> {
    long countByUser_UserIdAndPurposeAndChannelAndCreatedAtAfter(
            Integer userId, AuthChallengePurpose purpose, AuthChallengeChannel channel, Instant createdAfter);

    Optional<AuthChallenge> findFirstByUser_UserIdAndPurposeAndChannelAndConsumedAtIsNullOrderByCreatedAtDesc(
            Integer userId, AuthChallengePurpose purpose, AuthChallengeChannel channel);

    List<AuthChallenge> findAllByUser_UserIdAndPurposeAndChannelAndConsumedAtIsNull(
            Integer userId, AuthChallengePurpose purpose, AuthChallengeChannel channel);
}
