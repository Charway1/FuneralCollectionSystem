package com.example.funeral_collection_system.security;

import com.example.funeral_collection_system.model.*;
import com.example.funeral_collection_system.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SecurityPolicyIntegrationTest {

    @Autowired private MockMvc mvc;
    @Autowired private UserRepository users;
    @Autowired private MemberRepository members;
    @Autowired private ContributionRepository contributions;
    @Autowired private FundCollectionRepository funds;
    @Autowired private FuneralRepository funerals;
    @Autowired private PayoutRepository payouts;
    @Autowired private AnnouncementRepository announcements;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @Test
    void registrationIsClosedAndOnlyAdminCanCreateAccountsWithoutCredentialOutput() throws Exception {
        Member member = member("Member");
        User admin = user("admin-create", Role.ADMIN, null);
        String body = "{\"username\":\"new-member\",\"password\":\"synthetic-password\"," 
                + "\"role\":\"MEMBER\",\"memberId\":" + member.getMemberId()
                + ",\"fullName\":\"New Member\",\"email\":\"new-member@example.test\",\"phone\":\"+233240000099\"}";

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/users").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/users").header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("password"))))
                .andExpect(content().string(not(containsString("synthetic-password"))));
        mvc.perform(post("/api/users").contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("MEMBER", "ADMIN")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesAllIssuedTokensForTheAccount() throws Exception {
        User admin = user("admin-logout", Role.ADMIN, null);
        String oldToken = bearer(admin);

        mvc.perform(post("/api/auth/logout").header("Authorization", oldToken))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/users").header("Authorization", oldToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/logout"))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin-logout\",\"password\":\"synthetic-password\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void treasurerCanReadAllFinanceButCannotWriteAndGetsOnlyFinanceFuneralFields() throws Exception {
        Member first = member("First");
        Member second = member("Second");
        contribution(first, "25.00");
        contribution(second, "40.00");
        Funeral funeral = funeral();
        funds.save(fund(funeral.getFuneralId()));
        payout(funeral);
        User treasurer = user("treasurer-read", Role.TREASURER, null);
        String token = bearer(treasurer);

        mvc.perform(get("/api/contributions").header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$[1]").exists());
        mvc.perform(get("/api/funds").header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].funeralId").value(funeral.getFuneralId()));
        mvc.perform(get("/api/payouts").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("deceasedName")))
                .andExpect(content().string(not(containsString("familyContact"))));
        mvc.perform(get("/api/funerals/financial-options").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("deceasedName")))
                .andExpect(content().string(not(containsString("familyContact"))));
        mvc.perform(get("/api/funerals").header("Authorization", token))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/contributions").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(contributionJson(first.getMemberId(), "50.00")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/funds").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/funds/1").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/payouts/1").header("Authorization", token))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/users").header("Authorization", token))
                .andExpect(status().isForbidden());
    }

    @Test
    void memberReadsOnlyOwnContributionsAndSubmissionCannotReassignOwnership() throws Exception {
        Member own = member("Own");
        Member other = member("Other");
        Contribution mine = contribution(own, "15.00");
        Contribution theirs = contribution(other, "35.00");
        User memberUser = user("member-own", Role.MEMBER, own);
        String token = bearer(memberUser);

        mvc.perform(get("/api/contributions").header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].contributionId").value(mine.getContributionId()))
                .andExpect(jsonPath("$[1]").doesNotExist());
        mvc.perform(get("/api/contributions/" + theirs.getContributionId()).header("Authorization", token))
                .andExpect(status().isOk()).andExpect(content().string(not(containsString("35.00"))));
        mvc.perform(put("/api/contributions/" + mine.getContributionId()).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(contributionJson(own.getMemberId(), "99.00")))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/contributions/" + mine.getContributionId()).header("Authorization", token))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/contributions").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(contributionJson(other.getMemberId(), "22.00")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.memberId").value(own.getMemberId()));
        assertEquals(2, contributions.findAllByMemberId(own.getMemberId()).size());
        assertEquals(1, contributions.findAllByMemberId(other.getMemberId()).size());
    }

    @Test
    void adminCanCorrectSubmittedContribution() throws Exception {
        Member member = member("Admin-owned");
        Contribution contribution = contribution(member, "12.00");
        User admin = user("admin-correct", Role.ADMIN, null);
        String token = bearer(admin);

        mvc.perform(put("/api/contributions/" + contribution.getContributionId()).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(contributionJson(member.getMemberId(), "18.00")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.amount").value(18.0));
        mvc.perform(delete("/api/contributions/" + contribution.getContributionId()).header("Authorization", token))
                .andExpect(status().isOk());
    }

    @Test
    void inactiveMemberAndDisabledAccountInvalidateOldTokensAndReactivationRequiresFreshLogin() throws Exception {
        Member member = member("Status");
        User memberUser = user("member-status", Role.MEMBER, member);
        User admin = user("admin-status", Role.ADMIN, null);
        Contribution historical = contribution(member, "75.00");
        String oldMemberToken = bearer(memberUser);
        String adminToken = bearer(admin);

        mvc.perform(patch("/api/members/" + member.getMemberId() + "/status")
                        .param("status", "INACTIVE").header("Authorization", adminToken))
                .andExpect(status().isOk());
        mvc.perform(get("/api/contributions").header("Authorization", oldMemberToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"member-status\",\"password\":\"synthetic-password\"}"))
                .andExpect(status().isUnauthorized());

        mvc.perform(patch("/api/members/" + member.getMemberId() + "/status")
                        .param("status", "ACTIVE").header("Authorization", adminToken))
                .andExpect(status().isOk());
        mvc.perform(get("/api/contributions").header("Authorization", oldMemberToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"member-status\",\"password\":\"synthetic-password\"}"))
                .andExpect(status().isOk());
        assertEquals(historical.getContributionId(), contributions.findById(historical.getContributionId()).orElseThrow()
                .getContributionId());

        String memberTokenAfterReactivation = bearer(users.findByUsername("member-status"));
        mvc.perform(patch("/api/users/" + memberUser.getUserId() + "/status")
                        .param("enabled", "false").header("Authorization", adminToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(false));
        mvc.perform(get("/api/contributions").header("Authorization", memberTokenAfterReactivation))
                .andExpect(status().isUnauthorized());
        assertEquals(1, contributions.findAllByMemberId(member.getMemberId()).size());
    }

    @Test
    void inactiveLinkedMemberDoesNotBlockAdminLoginOrToken() throws Exception {
        Member inactiveMember = member("AdminLinked");
        inactiveMember.setStatus("INACTIVE");
        members.save(inactiveMember);
        User admin = user("admin-linked-inactive", Role.ADMIN, inactiveMember);
        contribution(inactiveMember, "400.00");

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin-linked-inactive\",\"password\":\"synthetic-password\",\"requestedRole\":\"ADMIN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
        String adminToken = bearer(admin);
        mvc.perform(get("/api/users").header("Authorization", adminToken))
                .andExpect(status().isOk());
        mvc.perform(get("/api/contributions").header("Authorization", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].member.firstName").value("AdminLinked"))
                .andExpect(jsonPath("$[0].amount").value(400.0));
    }

    @Test
    void onlyAdminCanChangeFuneralsAndAnnouncementsAndLastAdminCannotBeDisabled() throws Exception {
        User secretary = user("secretary-access", Role.SECRETARY, null);
        User admin = user("sole-admin", Role.ADMIN, null);
        String secretaryToken = bearer(secretary);
        String adminToken = bearer(admin);

        mvc.perform(get("/api/announcements").header("Authorization", secretaryToken))
                .andExpect(status().isOk());
        mvc.perform(get("/api/funds").header("Authorization", secretaryToken))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/users/" + admin.getUserId() + "/status")
                        .param("enabled", "false").header("Authorization", secretaryToken))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/users/" + admin.getUserId() + "/status")
                        .param("enabled", "false").header("Authorization", adminToken))
                .andExpect(status().isConflict());
    }

    private Member member(String name) {
        Member member = new Member();
        member.setFirstName(name);
        member.setLastName("Test");
        member.setPhone("0240000000");
        member.setAddress("Synthetic address");
        member.setJoinDate(LocalDate.of(2024, 1, 1));
        member.setStatus("ACTIVE");
        return members.save(member);
    }

    private User user(String username, Role role, Member member) {
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode("synthetic-password"));
        user.setRole(role);
        user.setMember(member);
        user.setEnabled(true);
        return users.save(user);
    }

    private Contribution contribution(Member member, String amount) {
        Contribution contribution = new Contribution();
        contribution.setMemberId(member.getMemberId());
        contribution.setAmount(new BigDecimal(amount));
        contribution.setPaymentDate(LocalDate.of(2026, 1, 1));
        contribution.setPaymentMethod("CASH");
        return contributions.save(contribution);
    }

    private Funeral funeral() {
        Funeral funeral = new Funeral();
        funeral.setDeceasedName("Synthetic funeral");
        funeral.setFamilyContact("PRIVATE TEST CONTACT");
        funeral.setLocation("PRIVATE TEST LOCATION");
        funeral.setFuneralDate(LocalDate.of(2026, 2, 1));
        funeral.setStatus("PLANNED");
        return funerals.save(funeral);
    }

    private FundCollection fund(Integer funeralId) {
        FundCollection fund = new FundCollection();
        fund.setFuneralId(funeralId);
        fund.setTargetAmount(new BigDecimal("1000.00"));
        fund.setTotalAmount(new BigDecimal("100.00"));
        fund.setCollectedDate(LocalDate.of(2026, 1, 1));
        return fund;
    }

    private Payout payout(Funeral funeral) {
        Payout payout = new Payout();
        payout.setFuneral(funeral);
        payout.setAmount(new BigDecimal("50.00"));
        payout.setRecipientName("Synthetic recipient");
        payout.setPayoutDate(LocalDate.of(2026, 2, 1));
        return payouts.save(payout);
    }

    private String bearer(User user) {
        var details = new org.springframework.security.core.userdetails.User(
                user.getUsername(), user.getPassword(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        return "Bearer " + jwtService.generateToken(details, user.getTokenVersion());
    }

    private String contributionJson(Integer memberId, String amount) {
        return "{\"memberId\":" + memberId + ",\"amount\":" + amount
                + ",\"paymentDate\":\"2026-03-01\",\"paymentMethod\":\"CASH\"}";
    }
}
