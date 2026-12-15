package com.questionnaire.model.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record QuestionnaireRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 2000) String description,
        boolean responseEditing,
        @Valid List<QuestionRequest> questions
) {
}