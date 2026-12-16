package com.response.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class RespondentIdService {

    private final byte[] secret;

    public RespondentIdService(@Value("${hmac.secret}") String secret) {
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
    }

    public String derive(String sub, UUID questionnaireId) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));

            mac.update(lengthPrefixed("questionnaire-respondent:v1"));
            mac.update(lengthPrefixed("google"));
            mac.update(lengthPrefixed(sub));
            mac.update(lengthPrefixed(questionnaireId.toString()));

            return HexFormat.of().formatHex(mac.doFinal());
        } catch (Exception exception) {
            throw new IllegalStateException("Could not derive respondent ID", exception);
        }
    }

    private byte[] lengthPrefixed(String value) {
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        return ByteBuffer.allocate(Integer.BYTES + bytes.length)
                .putInt(bytes.length)
                .put(bytes)
                .array();
    }
}
