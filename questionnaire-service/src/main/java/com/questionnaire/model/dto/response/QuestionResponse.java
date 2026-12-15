package com.questionnaire.model.dto.response;

import com.questionnaire.model.entity.QuestionType;
import com.questionnaire.model.entity.Question;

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

    public static QuestionResponse from(Question question) {
        return new QuestionResponse(
                question.getId(),
                question.getPosition(),
                question.getType(),
                question.getText(),
                question.isRequired(),
                question.getScaleMin(),
                question.getScaleMax(),
                question.getOptions().stream().map(OptionResponse::from).toList()
        );
    }
}