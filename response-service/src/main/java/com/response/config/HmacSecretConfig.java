package com.response.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.nio.charset.StandardCharsets;

@Configuration
public class HmacSecretConfig {

    private final String secret;

    public HmacSecretConfig(@Value("${hmac.secret}") String secret) {
        this.secret = secret;
    }

    @PostConstruct
    void validate() {
        if (secret == null
                || secret.isBlank()
                || secret.getBytes(StandardCharsets.UTF_8).length < 16) {
            throw new IllegalStateException(
                    "HMAC_SECRET must be configured and contain at least 16 bytes"
            );
        }
    }
}
