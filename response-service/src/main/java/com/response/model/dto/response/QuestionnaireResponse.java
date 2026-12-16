package com.response.model.dto.response;

import com.response.model.entity.QuestionnaireStatus;

import java.util.List;
import java.util.UUID;

public record QuestionnaireResponse(
        UUID id,
        String title,
        String description,
        QuestionnaireStatus status,
        boolean responseEditing,
        List<QuestionResponse> questions
) {
}
