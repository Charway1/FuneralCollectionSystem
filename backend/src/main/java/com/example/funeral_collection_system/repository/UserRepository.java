package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.List;

public interface UserRepository
        extends JpaRepository<User, Integer> {

    User findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByPhone(String phone);

    boolean existsByEmailIgnoreCaseAndUserIdNot(String email, Integer userId);

    boolean existsByPhoneAndUserIdNot(String phone, Integer userId);

    User findByEmailIgnoreCase(String email);

    User findByPhone(String phone);

    boolean existsByRole(Role role);

    long countByRoleAndEnabledTrue(Role role);

    List<User> findAllByMember_MemberId(Integer memberId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.role = :role and u.enabled = true")
    List<User> lockEnabledUsersByRole(@Param("role") Role role);
}
