package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.Member;
import com.example.funeral_collection_system.repository.MemberRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import com.example.funeral_collection_system.service.MemberService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.lang.reflect.Proxy;
import java.time.LocalDate;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class MemberControllerStatusTest {

    private final Member member = new Member();
    private final AtomicInteger saveCalls = new AtomicInteger();
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        member.setMemberId(23);
        member.setFirstName("Ama");
        member.setLastName("Mensah");
        member.setPhone("0240000000");
        member.setAddress("Accra");
        member.setJoinDate(LocalDate.of(2024, 1, 10));
        member.setStatus("ACTIVE");

        MemberRepository repository = (MemberRepository) Proxy.newProxyInstance(
                MemberRepository.class.getClassLoader(),
                new Class<?>[]{MemberRepository.class},
                (proxy, method, args) -> {
                    if (method.getName().equals("findById")) {
                        return ((Integer) args[0]).equals(member.getMemberId())
                                ? Optional.of(member)
                                : Optional.empty();
                    }
                    if (method.getName().equals("save")) {
                        saveCalls.incrementAndGet();
                        return args[0];
                    }
                    if (method.getName().equals("deleteById")) {
                        throw new AssertionError("Member status changes must not delete records");
                    }
                    throw new UnsupportedOperationException("Unexpected repository call: " + method.getName());
                });

        UserRepository users = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(), new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> {
                    if (method.getName().equals("findAllByMember_MemberId")) return java.util.List.of();
                    throw new UnsupportedOperationException("Unexpected user repository call: " + method.getName());
                });
        mockMvc = standaloneSetup(new MemberController(new MemberService(repository, users))).build();
    }

    @Test
    void statusCanBeDeactivatedReactivatedAndLegacyDeleteOnlyDeactivates() throws Exception {
        mockMvc.perform(patch("/api/members/23/status").param("status", "INACTIVE"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value("INACTIVE"));
        assertMemberDetailsRemain();

        mockMvc.perform(patch("/api/members/23/status").param("status", "ACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        assertMemberDetailsRemain();

        mockMvc.perform(delete("/api/members/23"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        assertEquals("INACTIVE", member.getStatus());
        assertMemberDetailsRemain();
        assertEquals(3, saveCalls.get());
    }

    @Test
    void rejectsUnsupportedStatusesWithoutChangingTheMember() throws Exception {
        mockMvc.perform(patch("/api/members/23/status").param("status", "REMOVED"))
                .andExpect(status().isBadRequest());

        assertEquals("ACTIVE", member.getStatus());
        assertEquals(0, saveCalls.get());
    }

    private void assertMemberDetailsRemain() {
        assertEquals(23, member.getMemberId());
        assertEquals("Ama", member.getFirstName());
        assertEquals("Mensah", member.getLastName());
        assertEquals("0240000000", member.getPhone());
        assertEquals("Accra", member.getAddress());
        assertEquals(LocalDate.of(2024, 1, 10), member.getJoinDate());
    }
}
