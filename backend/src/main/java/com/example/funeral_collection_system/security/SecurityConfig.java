package com.example.funeral_collection_system.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.http.HttpStatus;

@Configuration
@EnableMethodSecurity
@Profile("!admin-password-recovery")
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http

                // Disable CSRF because we are building a REST API
                .csrf(csrf -> csrf.disable())

                // Allow MVC CORS configuration to handle browser preflight requests
                .cors(Customizer.withDefaults())

                // JWT is stateless
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )

                // Unauthenticated API requests should receive 401; authenticated users
                // who lack a required role continue to receive 403.
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))

                // Endpoint permissions
                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/logout").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/auth/recovery/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/verification/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/payments/callbacks/hubtel/**").permitAll()
                        .requestMatchers("/api/profile/**").authenticated()
                        .requestMatchers("/api/auth/register").denyAll()
                        .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()

                        .requestMatchers(HttpMethod.GET, "/api/users/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/users/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/users/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/users/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/members/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/members/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/members/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/members/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/members/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/contributions/**")
                        .hasAnyRole("ADMIN", "TREASURER", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/contributions/**")
                        .hasAnyRole("ADMIN", "MEMBER")
                        .requestMatchers(HttpMethod.PUT, "/api/contributions/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/contributions/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/contributions/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/payments/**")
                        .hasAnyRole("ADMIN", "TREASURER", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/contributions/*/payment-attempts")
                        .hasAnyRole("ADMIN", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/payments/attempts/*/refresh")
                        .hasAnyRole("ADMIN", "TREASURER", "MEMBER")

                        .requestMatchers(HttpMethod.GET, "/api/funds/**", "/api/fundcollections/**",
                                "/api/payouts/**").hasAnyRole("ADMIN", "TREASURER")
                        .requestMatchers(HttpMethod.POST, "/api/funds/**", "/api/fundcollections/**",
                                "/api/payouts/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/funds/**", "/api/fundcollections/**",
                                "/api/payouts/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/funds/**", "/api/fundcollections/**",
                                "/api/payouts/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/funds/**", "/api/fundcollections/**",
                                "/api/payouts/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/funerals/financial-options")
                        .hasAnyRole("ADMIN", "TREASURER")
                        .requestMatchers(HttpMethod.GET, "/api/funerals/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.POST, "/api/funerals/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.PUT, "/api/funerals/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.PATCH, "/api/funerals/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.DELETE, "/api/funerals/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/announcements/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.POST, "/api/announcements/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.PUT, "/api/announcements/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .requestMatchers(HttpMethod.DELETE, "/api/announcements/**")
                        .hasAnyRole("ADMIN", "SECRETARY")
                        .anyRequest().denyAll()
                )

                // Register JWT filter
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }

}
