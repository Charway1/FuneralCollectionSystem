package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.Role;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Profile("admin-password-recovery")
public class AdminPasswordRecoveryService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminPasswordRecoveryService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void resetEnabledAdministratorPassword(String username, String newPassword) {
        User user = userRepository.findByUsername(username);
        if (user == null || user.getRole() != Role.ADMIN || !user.isEnabled()) {
            throw new IllegalStateException("Recovery refused: the requested enabled administrator account was not found");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
    }
}
