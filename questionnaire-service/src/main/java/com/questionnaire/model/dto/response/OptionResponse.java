package com.questionnaire.model.dto.response;

import com.questionnaire.model.entity.QuestionOption;

import java.util.UUID;

public record OptionResponse(UUID id, int position, String label) {

    public static OptionResponse from(QuestionOption option) {
        return new OptionResponse(
                option.getId(),
                option.getPosition(),
                option.getLabel()
        );
    }
}