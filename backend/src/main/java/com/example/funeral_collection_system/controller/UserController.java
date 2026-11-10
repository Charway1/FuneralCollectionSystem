package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.dto.UserRequest;
import com.example.funeral_collection_system.dto.UserResponse;
import com.example.funeral_collection_system.dto.AccountAuditResponse;
import jakarta.validation.Valid;
import com.example.funeral_collection_system.service.UserService;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserResponse> getAllUsers() {
        return service.getAllUsers();
    }

    @GetMapping("/{id}")
    public Optional<UserResponse> getUserById(@PathVariable Integer id) {
        return service.getUserById(id);
    }

    @GetMapping("/{id}/audit")
    public List<AccountAuditResponse> getAuditHistory(@PathVariable Integer id) {
        return service.getAuditHistory(id);
    }

    @PostMapping
    public UserResponse createUser(@Valid @RequestBody UserRequest user) {
        return service.saveUser(user);
    }

    @PutMapping("/{id}")
    public UserResponse updateUser(@PathVariable Integer id, @Valid @RequestBody UserRequest user) {
        return service.updateUser(id, user);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<UserResponse> setEnabled(
            @PathVariable Integer id,
            @RequestParam boolean enabled) {
        return ResponseEntity.ok(service.setEnabled(id, enabled));
    }
}
