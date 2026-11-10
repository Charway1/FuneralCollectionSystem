package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.dto.ContributionResponse;
import com.example.funeral_collection_system.dto.MemberNameResponse;
import com.example.funeral_collection_system.model.Contribution;
import com.example.funeral_collection_system.model.Member;
import com.example.funeral_collection_system.repository.ContributionRepository;
import com.example.funeral_collection_system.repository.MemberRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import com.example.funeral_collection_system.model.Role;
import com.example.funeral_collection_system.model.User;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.Objects;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ContributionService {

    private final ContributionRepository repository;
    private final UserRepository userRepository;
    private final MemberRepository memberRepository;

    public ContributionService(ContributionRepository repository, UserRepository userRepository,
                               MemberRepository memberRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER', 'MEMBER')")
    public List<ContributionResponse> getAllContributions() {
        User user = currentUser();
        List<Contribution> contributions = user.getRole() == Role.MEMBER
                ? repository.findAllByMemberId(user.getMember().getMemberId())
                : repository.findAll();
        List<Integer> memberIds = contributions.stream()
                .map(Contribution::getMemberId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<Integer, MemberNameResponse> memberNames = memberRepository.findAllById(memberIds).stream()
                .collect(Collectors.toMap(Member::getMemberId,
                        member -> new MemberNameResponse(member.getMemberId(), member.getFirstName(), member.getLastName())));
        return contributions.stream().map(contribution -> toResponse(contribution, memberNames)).toList();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER', 'MEMBER')")
    public Optional<ContributionResponse> getContributionById(Integer id) {
        User user = currentUser();
        return repository.findById(id).filter(contribution -> user.getRole() != Role.MEMBER
                || Objects.equals(contribution.getMemberId(), user.getMember().getMemberId()))
                .map(contribution -> toResponse(contribution, memberRepository.findById(contribution.getMemberId())
                        .map(member -> new MemberNameResponse(member.getMemberId(), member.getFirstName(), member.getLastName()))
                        .orElse(null)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MEMBER')")
    public ContributionResponse saveContribution(Contribution contribution) {
        User user = currentUser();
        if (user.getRole() == Role.MEMBER) {
            contribution.setMemberId(user.getMember().getMemberId());
        } else if (user.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("You cannot create contributions");
        }
        if (contribution.getMemberId() == null || !memberRepository.existsById(contribution.getMemberId())) {
            throw new IllegalArgumentException("A valid member is required");
        }
        return toResponse(repository.save(contribution), memberRepository.findById(contribution.getMemberId())
                .map(member -> new MemberNameResponse(member.getMemberId(), member.getFirstName(), member.getLastName()))
                .orElse(null));
    }

    @PreAuthorize("hasRole('ADMIN')")
    public ContributionResponse updateContribution(Integer id, Contribution details) {
        requireAdmin();
        Contribution contribution = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Contribution not found"));
        contribution.setMemberId(details.getMemberId());
        if (contribution.getMemberId() == null || !memberRepository.existsById(contribution.getMemberId())) {
            throw new IllegalArgumentException("A valid member is required");
        }
        contribution.setAmount(details.getAmount());
        contribution.setPaymentDate(details.getPaymentDate());
        contribution.setPaymentMethod(details.getPaymentMethod());
        return toResponse(repository.save(contribution), memberRepository.findById(contribution.getMemberId())
                .map(member -> new MemberNameResponse(member.getMemberId(), member.getFirstName(), member.getLastName()))
                .orElse(null));
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteContribution(Integer id) {
        requireAdmin();
        repository.deleteById(id);
    }

    private User currentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username);
        if (user == null || !user.isEnabled()) {
            throw new AccessDeniedException("Account is not active");
        }
        if (user.getRole() == Role.MEMBER && user.getMember() == null) {
            throw new AccessDeniedException("Member account is not linked to a member");
        }
        if (user.getRole() == Role.MEMBER && (user.getMember().getStatus() == null
                || !"ACTIVE".equalsIgnoreCase(user.getMember().getStatus().trim()))) {
            throw new AccessDeniedException("Member account is not active");
        }
        return user;
    }

    private ContributionResponse toResponse(Contribution contribution, Map<Integer, MemberNameResponse> memberNames) {
        return toResponse(contribution, memberNames.get(contribution.getMemberId()));
    }

    private ContributionResponse toResponse(Contribution contribution, MemberNameResponse member) {
        return new ContributionResponse(contribution.getContributionId(), contribution.getMemberId(), member,
                contribution.getAmount(), contribution.getPaymentDate(), contribution.getPaymentMethod());
    }

    private void requireAdmin() {
        if (currentUser().getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only an administrator may change submitted contributions");
        }
    }
}
