package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.service.ContributionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import com.example.funeral_collection_system.repository.ContributionRepository;
import com.example.funeral_collection_system.repository.MemberRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import com.example.funeral_collection_system.model.Role;
import com.example.funeral_collection_system.model.User;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.lang.reflect.Proxy;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class ContributionControllerDeleteResponseTest {

    private MockMvc mockMvc;
    private AtomicBoolean deleteCalled;

    @BeforeEach
    void setUp() {
        deleteCalled = new AtomicBoolean(false);
        ContributionRepository repository = (ContributionRepository) Proxy.newProxyInstance(
                ContributionRepository.class.getClassLoader(),
                new Class<?>[]{ContributionRepository.class},
                (proxy, method, args) -> {
                    if (method.getName().equals("deleteById")) {
                        deleteCalled.set(true);
                        return null;
                    }
                    throw new UnsupportedOperationException("Unexpected repository call: " + method.getName());
                });
        User admin = new User();
        admin.setUsername("test-admin");
        admin.setRole(Role.ADMIN);
        UserRepository users = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(), new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> method.getName().equals("findByUsername") ? admin
                        : throwUnexpected(method.getName()));
        MemberRepository members = (MemberRepository) Proxy.newProxyInstance(
                MemberRepository.class.getClassLoader(), new Class<?>[]{MemberRepository.class},
                (proxy, method, args) -> throwUnexpected(method.getName()));
        ContributionService contributionService = new ContributionService(repository, users, members);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("test-admin", "", java.util.List.of()));
        mockMvc = standaloneSetup(new ContributionController(contributionService)).build();
    }

    private Object throwUnexpected(String method) {
        throw new UnsupportedOperationException("Unexpected repository call: " + method);
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deleteRespondsWithPlainTextAndDoesNotNeedADatabase() throws Exception {
        mockMvc.perform(delete("/api/contributions/17"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_PLAIN))
                .andExpect(content().string("Contribution deleted successfully"));

        assertTrue(deleteCalled.get());
    }
}
