package com.example.funeral_collection_system.security;

import com.example.funeral_collection_system.service.AdminPasswordRecoveryService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** One-shot, operator-run recovery. This is not an HTTP endpoint. */
@Component
@Profile("admin-password-recovery")
public class AdminPasswordRecoveryRunner implements ApplicationRunner {

    private static final String CONFIRMATION = "RESET_EXISTING_ADMIN_PASSWORD";
    private final AdminPasswordRecoveryService recoveryService;

    public AdminPasswordRecoveryRunner(AdminPasswordRecoveryService recoveryService) {
        this.recoveryService = recoveryService;
    }

    @Override
    public void run(ApplicationArguments args) {
        String confirmation = System.getenv("ADMIN_RECOVERY_CONFIRM");
        String username = System.getenv("ADMIN_RECOVERY_USERNAME");
        String newPassword = System.getenv("ADMIN_RECOVERY_NEW_PASSWORD");

        if (!CONFIRMATION.equals(confirmation)) {
            throw new IllegalStateException("Recovery refused: the explicit confirmation variable is missing");
        }
        if (username == null || username.isBlank() || newPassword == null || newPassword.length() < 12) {
            throw new IllegalStateException("Recovery refused: supply the target username and a password of at least 12 characters");
        }

        recoveryService.resetEnabledAdministratorPassword(username.trim(), newPassword);
        System.out.println("Administrator password reset succeeded; existing tokens were revoked.");
    }
}
