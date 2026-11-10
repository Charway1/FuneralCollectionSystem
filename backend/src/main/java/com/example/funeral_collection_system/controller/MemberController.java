package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.Member;
import com.example.funeral_collection_system.model.MemberStatus;
import com.example.funeral_collection_system.service.MemberService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Optional;

@CrossOrigin(origins = "http://localhost:5173") 
@RestController
@RequestMapping("/api/members")
@Tag(name = "Members", description = "Manage funeral members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @Operation(summary = "Get all members")
    @GetMapping
    public List<Member> getAllMembers() {
        return memberService.getAllMembers();
    }

    @Operation(summary = "Get member by ID")
    @GetMapping("/{id}")
    public Optional<Member> getMemberById(@PathVariable Integer id) {
        return memberService.getMemberById(id);
    }

    @Operation(summary = "Create a new member")
    @PostMapping
    public Member createMember(@Valid @RequestBody Member member) {
        return memberService.saveMember(member);
    }

    @Operation(summary = "Update an existing member")
    @PutMapping("/{id}")
    public Member updateMember(
            @PathVariable Integer id,
            @RequestBody Member member) {

        return memberService.updateMember(id, member);
    }

    @Operation(summary = "Activate or deactivate a member")
    @PatchMapping("/{id}/status")
    public ResponseEntity<Member> updateMemberStatus(
            @PathVariable Integer id,
            @RequestParam MemberStatus status) {

        return memberService.updateStatus(id, status)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Operation(summary = "Deactivate a member without removing their history")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateMember(@PathVariable Integer id) {
        if (memberService.deactivateMember(id).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }
}
