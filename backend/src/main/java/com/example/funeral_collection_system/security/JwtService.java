package com.example.funeral_collection_system.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.auth0.jwt.interfaces.JWTVerifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.security.core.userdetails.UserDetails;

import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expirationMs:3600000}")
    private long jwtExpirationMs;

    private Algorithm getAlgorithm() {
        return Algorithm.HMAC256(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(UserDetails userDetails, long tokenVersion) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + jwtExpirationMs);

        return JWT.create()
                .withSubject(userDetails.getUsername())
                .withClaim("tokenVersion", tokenVersion)
                .withIssuedAt(now)
                .withExpiresAt(expiry)
                .sign(getAlgorithm());
    }

    public String extractUsername(String token) {
        DecodedJWT jwt = decode(token);
        return jwt.getSubject();
    }

    public Long extractTokenVersion(String token) {
        DecodedJWT jwt = decode(token);
        return jwt.getClaim("tokenVersion").asLong();
    }

    public boolean validateToken(String token, UserDetails userDetails) {
        try {
            DecodedJWT jwt = decode(token);
            String username = jwt.getSubject();
            Date exp = jwt.getExpiresAt();
            return username.equals(userDetails.getUsername()) && exp != null && exp.after(new Date());
        } catch (JWTVerificationException ex) {
            return false;
        }
    }

    private DecodedJWT decode(String token) {
        JWTVerifier verifier = JWT.require(getAlgorithm()).build();
        return verifier.verify(token);
    }

}
