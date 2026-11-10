package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.dto.LoginRequest;
import com.example.funeral_collection_system.dto.LoginResponse;
import com.example.funeral_collection_system.dto.ContactChannelRequest;
import com.example.funeral_collection_system.dto.RecoveryRequest;
import com.example.funeral_collection_system.dto.RecoveryCompleteRequest;
import com.example.funeral_collection_system.dto.VerifyContactRequest;
import com.example.funeral_collection_system.service.AuthService;
import com.example.funeral_collection_system.service.AuthFlowService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final AuthService authService;
    private final AuthFlowService authFlowService;

    public AuthController(
            AuthService authService, AuthFlowService authFlowService) {

        this.authService = authService;
        this.authFlowService = authFlowService;
    }

    @PostMapping("/login")
    public LoginResponse login(
            @RequestBody LoginRequest request) {

        return authService.login(request);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        authService.logout();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/verification/request")
    public Map<String, String> requestVerification(@Valid @RequestBody ContactChannelRequest request) {
        return Map.of("message", authFlowService.requestContactVerification(request.channel()));
    }

    @PostMapping("/verification/confirm")
    public Map<String, String> verifyContact(@Valid @RequestBody VerifyContactRequest request) {
        return Map.of("message", authFlowService.verifyContact(request.channel(), request.code()));
    }

    @PostMapping("/recovery/request")
    public Map<String, String> requestRecovery(@Valid @RequestBody RecoveryRequest request) {
        return Map.of("message", authFlowService.requestPasswordRecovery(request.identifier(), request.channel()));
    }

    @PostMapping("/recovery/complete")
    public ResponseEntity<Void> completeRecovery(@Valid @RequestBody RecoveryCompleteRequest request) {
        authFlowService.completePasswordRecovery(request.identifier(), request.channel(), request.code(), request.newPassword());
        return ResponseEntity.noContent().build();
    }
}
