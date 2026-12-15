package com.questionnaire.model.dto.response;

import com.questionnaire.model.entity.QuestionnaireStatus;
import com.questionnaire.model.entity.Questionnaire;

import java.time.Instant;
import java.util.UUID;

public record QuestionnaireSummaryResponse(
        UUID id,
        String title,
        QuestionnaireStatus status,
        boolean responseEditing,
        Instant createdAt,
        Instant publishedAt
) {

    public static QuestionnaireSummaryResponse from(Questionnaire questionnaire) {
        return new QuestionnaireSummaryResponse(
                questionnaire.getId(),
                questionnaire.getTitle(),
                questionnaire.getStatus(),
                questionnaire.isResponseEditing(),
                questionnaire.getCreatedAt(),
                questionnaire.getPublishedAt()
        );
    }
}