package com.response.model.dto.response;

import com.response.model.entity.QuestionType;

import java.util.List;
import java.util.UUID;

public record QuestionResponse(
        UUID id,
        int position,
        QuestionType type,
        String text,
        boolean required,
        Integer scaleMin,
        Integer scaleMax,
        List<OptionResponse> options
) {
}
