package com.questionnaire.controller;

import com.questionnaire.*;
import com.questionnaire.model.ApiError;
import com.questionnaire.model.VerifiedIdentity;
import com.questionnaire.service.GoogleTokenVerifierService;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Optional;

@RestController
public class AuthController {
    private final GoogleTokenVerifierService tokenVerifierService;

    public AuthController(GoogleTokenVerifierService tokenVerifierService) {
        this.tokenVerifierService = tokenVerifierService;
    }

    @GetMapping("/auth/verify")
    public ResponseEntity<?> verify(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false)
            String authorization
    ) {
        Optional<String> token = extractBearerToken(authorization);
        if (token.isEmpty()) {
            return unauthorized();
        }

        final Optional<VerifiedIdentity> identity;
        try {
            identity = tokenVerifierService.verify(token.get());
        } catch (IOException | GeneralSecurityException verificationFailure) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new ApiError(
                            "AUTH_VERIFICATION_UNAVAILABLE",
                            "Token verification is temporarily unavailable"
                    ));
        }

        if (identity.isEmpty()) {
            return unauthorized();
        }

        VerifiedIdentity verified = identity.get();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-User-Sub", verified.sub())
                .header("X-User-Email", verified.email())
                .build();
    }

    private Optional<String> extractBearerToken(String authorization) {
        if (authorization == null
                || authorization.length() <= 7
                || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return Optional.empty();
        }

        String token = authorization.substring(7).trim();
        return token.isEmpty() ? Optional.empty() : Optional.of(token);
    }

    private ResponseEntity<ApiError> unauthorized() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .header(HttpHeaders.WWW_AUTHENTICATE, "Bearer")
                .body(new ApiError("UNAUTHORIZED", "A valid Google ID token is required"));
    }
}
