package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.dto.UserRequest;
import com.example.funeral_collection_system.dto.UserResponse;
import com.example.funeral_collection_system.model.FundCollection;
import com.example.funeral_collection_system.model.Role;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.FundCollectionRepository;
import com.example.funeral_collection_system.repository.MemberRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import com.example.funeral_collection_system.repository.AccountAuditEventRepository;
import com.example.funeral_collection_system.model.AccountAuditEvent;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.lang.reflect.Proxy;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class WorkflowServiceTest {

    @Test
    void fundUpdateKeepsFuneralAssociationInSyncWithSubmittedForm() {
        AtomicReference<FundCollection> stored = new AtomicReference<>();
        FundCollection existing = new FundCollection();
        existing.setFuneralId(4);
        FundCollectionRepository repository = (FundCollectionRepository) Proxy.newProxyInstance(
                FundCollectionRepository.class.getClassLoader(), new Class<?>[]{FundCollectionRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "findById" -> Optional.of(existing);
                    case "save" -> { stored.set((FundCollection) args[0]); yield args[0]; }
                    default -> throw new UnsupportedOperationException(method.getName());
                });
        FundCollectionService service = new FundCollectionService(repository);
        FundCollection changes = new FundCollection();
        changes.setFuneralId(8);
        changes.setTotalAmount(new BigDecimal("125.50"));
        changes.setTargetAmount(new BigDecimal("500.00"));

        FundCollection updated = service.updateFund(10, changes);

        assertEquals(8, updated.getFuneralId());
        assertEquals(new BigDecimal("125.50"), updated.getTotalAmount());
        assertSame(existing, stored.get());
    }

    @Test
    void userCreationEncodesPasswordAndReturnsSafeResponse() {
        AtomicReference<User> stored = new AtomicReference<>();
        UserRepository users = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(), new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> {
                    if (method.getName().equals("save")) {
                        User saved = (User) args[0];
                        saved.setUserId(3);
                        stored.set(saved);
                        return saved;
                    }
                    if (method.getName().equals("findById")) return Optional.ofNullable(stored.get());
                    if (method.getName().equals("existsByUsername")
                            || method.getName().startsWith("existsByEmail")
                            || method.getName().startsWith("existsByPhone")) return false;
                    if (method.getName().equals("findByUsername")) return stored.get();
                    throw new UnsupportedOperationException(method.getName());
                });
        MemberRepository members = (MemberRepository) Proxy.newProxyInstance(
                MemberRepository.class.getClassLoader(), new Class<?>[]{MemberRepository.class},
                (proxy, method, args) -> { throw new UnsupportedOperationException(method.getName()); });
        PasswordEncoder encoder = new PasswordEncoder() {
            @Override public String encode(CharSequence rawPassword) { return "encoded-value"; }
            @Override public boolean matches(CharSequence rawPassword, String encodedPassword) { return false; }
        };
        AccountAuditEventRepository auditRepository = (AccountAuditEventRepository) Proxy.newProxyInstance(
                AccountAuditEventRepository.class.getClassLoader(), new Class<?>[]{AccountAuditEventRepository.class},
                (proxy, method, args) -> method.getName().equals("save") ? (AccountAuditEvent) args[0]
                        : throwUnsupported(method.getName()));
        UserService service = new UserService(users, members, encoder, new AccountAuditService(auditRepository), auditRepository);

        UserResponse response = service.saveUser(new UserRequest("treasurer", "new-secret-123", Role.TREASURER, null,
                "Treasurer User", "treasurer@example.test", "0240000001"));

        assertEquals(new UserResponse(3, "treasurer", Role.TREASURER, null, true,
                "Treasurer User", "treasurer@example.test", "+233240000001", false, false), response);
        assertEquals("encoded-value", stored.get().getPassword());

        UserResponse updated = service.updateUser(3, new UserRequest("lead-treasurer", null, Role.ADMIN, null,
                "Treasurer User", "treasurer@example.test", "+233240000001"));
        assertEquals(new UserResponse(3, "lead-treasurer", Role.ADMIN, null, true,
                "Treasurer User", "treasurer@example.test", "+233240000001", false, false), updated);
        assertEquals("encoded-value", stored.get().getPassword());
    }

    private static Object throwUnsupported(String method) {
        throw new UnsupportedOperationException(method);
    }
}
