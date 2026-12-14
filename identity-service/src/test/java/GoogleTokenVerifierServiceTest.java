import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.questionnaire.service.GoogleTokenVerifierService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleTokenVerifierServiceTest {
    @Mock
    private GoogleIdTokenVerifier verifier;

    private GoogleTokenVerifierService service;

    @BeforeEach
    void setUp() {
        service = new GoogleTokenVerifierService(verifier);
    }

    @Test
    void returnsIdentityForVerifiedToken() throws Exception {
        when(verifier.verify(any(GoogleIdToken.class))).thenReturn(true);

        var result = service.verify(token(true));

        assertTrue(result.isPresent());
        assertEquals("google-user-123", result.get().sub());
        assertEquals("student@example.com", result.get().email());
    }

    @Test
    void rejectsUnverifiedEmail() throws Exception {
        when(verifier.verify(any(GoogleIdToken.class))).thenReturn(true);

        var result = service.verify(token(false));

        assertTrue(result.isEmpty());
    }

    @Test
    void rejectsTokenWhenGoogleVerifierRejectsIt() throws Exception {
        when(verifier.verify(any(GoogleIdToken.class))).thenReturn(false);

        var result = service.verify(token(true));

        assertTrue(result.isEmpty());
    }

    private String token(boolean emailVerified) {
        String header = base64Url(
                "{\"alg\":\"RS256\",\"typ\":\"JWT\"}"
        );
        String payload = base64Url(
                "{\"iss\":\"https://accounts.google.com\","
                        + "\"aud\":\"test-client\","
                        + "\"sub\":\"google-user-123\","
                        + "\"email\":\"student@example.com\","
                        + "\"email_verified\":" + emailVerified + ","
                        + "\"exp\":4102444800}"
        );

        return header + "." + payload + "." + base64Url("signature");
    }

    private String base64Url(String value) {
        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }
}