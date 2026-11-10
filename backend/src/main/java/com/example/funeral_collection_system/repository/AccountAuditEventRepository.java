package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.AccountAuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AccountAuditEventRepository extends JpaRepository<AccountAuditEvent, Long> {
    List<AccountAuditEvent> findBySubjectUserIdOrderByHappenedAtDesc(Integer subjectUserId);
}
