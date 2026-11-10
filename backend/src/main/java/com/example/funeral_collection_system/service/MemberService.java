package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.Member;
import com.example.funeral_collection_system.model.MemberStatus;
import com.example.funeral_collection_system.repository.MemberRepository;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
@PreAuthorize("hasRole('ADMIN')")
public class MemberService {

    private final MemberRepository memberRepository;
    private final UserRepository userRepository;

    public MemberService(MemberRepository memberRepository, UserRepository userRepository) {
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
    }

    public List<Member> getAllMembers() {
        return memberRepository.findAll();
    }

    public Optional<Member> getMemberById(Integer id) {
        return memberRepository.findById(id);
    }

    public Member saveMember(Member member) {
        if (member.getStatus() == null || member.getStatus().isBlank()) {
            member.setStatus(MemberStatus.INACTIVE.name());
        }
        if (!MemberStatus.ACTIVE.name().equals(member.getStatus())
                && !MemberStatus.INACTIVE.name().equals(member.getStatus())) {
            throw new IllegalArgumentException("Unsupported member status");
        }
        return memberRepository.save(member);
    }

    public Member updateMember(Integer id, Member memberDetails) {

        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        member.setFirstName(memberDetails.getFirstName());
        member.setLastName(memberDetails.getLastName());
        member.setPhone(memberDetails.getPhone());
        member.setAddress(memberDetails.getAddress());
        member.setJoinDate(memberDetails.getJoinDate());

        return memberRepository.save(member);
    }

    public Optional<Member> updateStatus(Integer id, MemberStatus status) {
        return memberRepository.findById(id).map(member -> {
            if (!status.name().equals(member.getStatus())) {
                member.setStatus(status.name());
                userRepository.findAllByMember_MemberId(id).forEach(user -> {
                    user.setTokenVersion(user.getTokenVersion() + 1);
                    userRepository.save(user);
                });
            }
            return memberRepository.save(member);
        });
    }

    public Optional<Member> deactivateMember(Integer id) {
        return updateStatus(id, MemberStatus.INACTIVE);
    }
}
