package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.dto.ProfileUpdateRequest;
import com.example.funeral_collection_system.dto.DeleteAccountRequest;
import com.example.funeral_collection_system.dto.UserResponse;
import com.example.funeral_collection_system.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(origins = "http://localhost:5173")
public class ProfileController {
    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) { this.profileService = profileService; }

    @GetMapping("/me")
    public UserResponse getMyProfile() { return profileService.getCurrentProfile(); }

    @PutMapping("/me")
    public UserResponse updateMyProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return profileService.updateCurrentProfile(request);
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteMyAccount(@Valid @RequestBody DeleteAccountRequest request) {
        profileService.deleteCurrentAccount(request.currentPassword());
        return ResponseEntity.noContent().build();
    }
}
