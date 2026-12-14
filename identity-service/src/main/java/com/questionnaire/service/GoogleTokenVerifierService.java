package com.questionnaire.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.json.gson.GsonFactory;
import com.questionnaire.model.VerifiedIdentity;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Optional;

@Service
public class GoogleTokenVerifierService {
    private final GoogleIdTokenVerifier verifier;

    public GoogleTokenVerifierService(GoogleIdTokenVerifier verifier) {
        this.verifier = verifier;
    }

    public Optional<VerifiedIdentity> verify(String token)
            throws GeneralSecurityException, IOException {
        final GoogleIdToken idToken;
        try {
            idToken = GoogleIdToken.parse(GsonFactory.getDefaultInstance(), token);
        } catch (IOException | IllegalArgumentException malformedToken) {
            return Optional.empty();
        }

        if (!verifier.verify(idToken)) {
            return Optional.empty();
        }

        GoogleIdToken.Payload payload = idToken.getPayload();
        String sub = payload.getSubject();
        String email = payload.getEmail();

        if (!Boolean.TRUE.equals(payload.getEmailVerified())
                || sub == null || sub.isBlank()
                || email == null || email.isBlank()) {
            return Optional.empty();
        }

        return Optional.of(new VerifiedIdentity(sub, email));
    }
}