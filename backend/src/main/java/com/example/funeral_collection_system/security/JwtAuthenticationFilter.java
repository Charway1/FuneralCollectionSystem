package com.example.funeral_collection_system.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import com.example.funeral_collection_system.model.User;
import com.example.funeral_collection_system.repository.UserRepository;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

/**
 * JWT authentication filter that validates tokens and sets SecurityContext.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        final String authHeader = request.getHeader("Authorization");
        final String prefix = "Bearer ";
        String token = null;
        String username = null;

        if (authHeader != null && authHeader.startsWith(prefix)) {
            token = authHeader.substring(prefix.length());
            try {
                username = jwtService.extractUsername(token);
            } catch (Exception ex) {
                // invalid token; leave username null
            }
        }

        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                User user = userRepository.findByUsername(username);
                Long tokenVersion = jwtService.extractTokenVersion(token);
                if (user != null && user.isEnabled() && isMemberActive(user)
                        && tokenVersion != null && tokenVersion == user.getTokenVersion()) {
                    List<SimpleGrantedAuthority> authorities = List.of(
                            new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));
                    org.springframework.security.core.userdetails.UserDetails userDetails =
                            new org.springframework.security.core.userdetails.User(
                                    user.getUsername(), user.getPassword(), authorities);

                    if (jwtService.validateToken(token, userDetails)) {
                        UsernamePasswordAuthenticationToken authToken =
                                new UsernamePasswordAuthenticationToken(username, null, authorities);
                        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(authToken);
                    }
                }
            } catch (Exception ex) {
                SecurityContextHolder.clearContext();
            }
        }

        if (authHeader != null && authHeader.startsWith(prefix)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or revoked token");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean isMemberActive(User user) {
        if (user.getRole() != com.example.funeral_collection_system.model.Role.MEMBER) {
            return true;
        }
        if (user.getMember() == null) {
            return false;
        }
        String status = user.getMember().getStatus();
        return status != null && "ACTIVE".equalsIgnoreCase(status.trim());
    }
}
