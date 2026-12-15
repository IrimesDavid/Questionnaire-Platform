package com.questionnaire.model.dto.response;


import com.fasterxml.jackson.annotation.JsonInclude;
import com.questionnaire.model.entity.QuestionnaireStatus;
import com.questionnaire.model.entity.Questionnaire;

import java.util.List;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record PublicQuestionnaireResponse(
        UUID id,
        String title,
        String description,
        QuestionnaireStatus status,
        Boolean responseEditing,
        List<QuestionResponse> questions
) {

    public static PublicQuestionnaireResponse closed(Questionnaire questionnaire) {
        return new PublicQuestionnaireResponse(
                questionnaire.getId(),
                questionnaire.getTitle(),
                null,
                questionnaire.getStatus(),
                null,
                null
        );
    }

    public static PublicQuestionnaireResponse open(Questionnaire questionnaire) {
        return new PublicQuestionnaireResponse(
                questionnaire.getId(),
                questionnaire.getTitle(),
                questionnaire.getDescription(),
                questionnaire.getStatus(),
                questionnaire.isResponseEditing(),
                questionnaire.getQuestions().stream()
                        .map(QuestionResponse::from)
                        .toList()
        );
    }
}
