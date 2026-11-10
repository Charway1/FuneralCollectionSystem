package com.example.funeral_collection_system.security;

import com.example.funeral_collection_system.model.Role;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * One-time, non-HTTP bootstrap for an empty installation. Enable only with the
 * explicit bootstrap-admin profile and provide credentials through the process
 * environment. It refuses to run if any ADMIN account already exists.
 */
@Component
@Profile("bootstrap-admin")
public class InitialAdminBootstrap implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public InitialAdminBootstrap(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            throw new IllegalStateException("Bootstrap refused because an administrator account already exists");
        }

        String username = System.getenv("BOOTSTRAP_ADMIN_USERNAME");
        String password = System.getenv("BOOTSTRAP_ADMIN_PASSWORD");
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            throw new IllegalStateException("Bootstrap administrator credentials must be supplied through environment variables");
        }
        if (userRepository.existsByUsername(username)) {
            throw new IllegalStateException("Bootstrap refused because the requested username already exists");
        }

        User admin = new User();
        admin.setUsername(username);
        admin.setPassword(passwordEncoder.encode(password));
        admin.setRole(Role.ADMIN);
        admin.setEnabled(true);
        admin.setTokenVersion(0L);
        userRepository.save(admin);
    }
}
