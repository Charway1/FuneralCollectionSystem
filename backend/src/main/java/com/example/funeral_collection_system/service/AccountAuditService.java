package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.AccountAuditEvent;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.AccountAuditEventRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class AccountAuditService {
    private final AccountAuditEventRepository repository;

    public AccountAuditService(AccountAuditEventRepository repository) {
        this.repository = repository;
    }

    public void record(User subject, String action) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String actor = authentication == null || authentication.getName() == null
                ? "system" : authentication.getName();
        repository.save(new AccountAuditEvent(actor, subject.getUserId(), subject.getUsername(), action, Instant.now()));
    }
}
