package com.response.service;

import com.response.model.dto.response.QuestionnaireResponse;
import com.response.model.exception.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.UUID;

@Service
public class QuestionnaireClient {

    private final RestClient restClient;

    public QuestionnaireClient(RestClient questionnaireRestClient) {
        this.restClient = questionnaireRestClient;
    }

    public QuestionnaireResponse getPublic(UUID questionnaireId) {
        try {
            return restClient.get()
                    .uri("/api/public/questionnaires/{id}", questionnaireId)
                    .retrieve()
                    .body(QuestionnaireResponse.class);
        } catch (RestClientResponseException exception) {
            throw new NotFoundException("Questionnaire not found");
        } catch (RestClientException exception) {
            throw new IllegalStateException(
                    "Questionnaire service is unavailable",
                    exception
            );
        }
    }

    public QuestionnaireResponse getOwned(
            UUID questionnaireId,
            String userSub,
            String userEmail
    ) {
        try {
            return restClient.get()
                    .uri("/api/questionnaires/{id}", questionnaireId)
                    .header("X-User-Sub", userSub)
                    .header("X-User-Email", userEmail)
                    .retrieve()
                    .body(QuestionnaireResponse.class);
        } catch (RestClientResponseException exception) {
            return null;
        } catch (RestClientException exception) {
            throw new IllegalStateException(
                    "Questionnaire service is unavailable",
                    exception
            );
        }
    }
}
