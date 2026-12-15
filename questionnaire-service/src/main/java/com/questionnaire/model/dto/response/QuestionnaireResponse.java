package com.questionnaire.model.dto.response;


import com.questionnaire.model.entity.QuestionnaireStatus;
import com.questionnaire.model.entity.Questionnaire;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record QuestionnaireResponse(
        UUID id,
        String title,
        String description,
        QuestionnaireStatus status,
        boolean responseEditing,
        Instant createdAt,
        Instant publishedAt,
        List<QuestionResponse> questions
) {

    public static QuestionnaireResponse from(Questionnaire questionnaire) {
        return new QuestionnaireResponse(
                questionnaire.getId(),
                questionnaire.getTitle(),
                questionnaire.getDescription(),
                questionnaire.getStatus(),
                questionnaire.isResponseEditing(),
                questionnaire.getCreatedAt(),
                questionnaire.getPublishedAt(),
                questionnaire.getQuestions().stream()
                        .map(QuestionResponse::from)
                        .toList()
        );
    }
}