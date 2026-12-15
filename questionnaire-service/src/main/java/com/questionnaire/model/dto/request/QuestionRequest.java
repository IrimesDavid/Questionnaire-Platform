package com.questionnaire.model.dto.request;

import com.questionnaire.model.entity.QuestionType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record QuestionRequest(
        @NotNull QuestionType type,
        @NotBlank @Size(max = 1000) String text,
        boolean required,
        Integer scaleMin,
        Integer scaleMax,
        @Valid List<OptionRequest> options
) {
}