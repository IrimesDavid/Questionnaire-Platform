package com.response.model.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record AnswerRequest(
        @JsonAlias("question_id")
        UUID questionId,
        @JsonAlias("option_ids")
        List<UUID> optionIds,
        @JsonAlias("text_value")
        @Size(max = 2000) String textValue,
        @JsonAlias("rating_value")
        Integer ratingValue
) {
}
