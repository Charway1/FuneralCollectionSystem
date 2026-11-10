package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.dto.LoginRequest;
import com.example.funeral_collection_system.dto.LoginResponse;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.context.SecurityContextHolder;
import com.example.funeral_collection_system.security.JwtService;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {

        User user = userRepository.findByUsername(
                request.getUsername()
        );

        if (user == null) {

            throw invalidCredentials();
        }

        if (!user.isEnabled() || !isMemberActive(user)) {
            throw invalidCredentials();
        }

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        )) {

            throw invalidCredentials();
        }

        if (request.getRequestedRole() != null
                && request.getRequestedRole() != user.getRole()) {
            throw invalidCredentials();
        }

        UserDetails userDetails = new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                user.getPassword(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
        String token = jwtService.generateToken(userDetails, user.getTokenVersion());

        return new LoginResponse(
                token,
                user.getUsername(),
                user.getRole().name()
        );
    }

    public void logout() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username);
        if (user != null) {
            user.setTokenVersion(user.getTokenVersion() + 1);
            userRepository.save(user);
        }
    }

    private boolean isMemberActive(User user) {
        if (user.getRole() != com.example.funeral_collection_system.model.Role.MEMBER) {
            return true;
        }
        if (user.getMember() == null) {
            return false;
        }
        com.example.funeral_collection_system.model.Member member = user.getMember();
        return member.getStatus() != null && "ACTIVE".equalsIgnoreCase(member.getStatus().trim());
    }

    private ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
    }

}
