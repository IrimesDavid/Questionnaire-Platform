package com.response.model.dto.response;

import com.response.model.entity.Response;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record ResponseResponse(
        UUID id,
        UUID questionnaireId,
        Instant submittedAt,
        Instant updatedAt,
        List<Answer> answers
) {
    public static ResponseResponse from(Response response) {
        List<Answer> answers = new ArrayList<>();

        for (Map.Entry<String, Object> entry
                : response.getAnswers().entrySet()) {
            @SuppressWarnings("unchecked")
            Map<String, Object> value = (Map<String, Object>) entry.getValue();

            List<UUID> optionIds = new ArrayList<>();
            Object rawOptionIds = value.get("optionIds");
            if (rawOptionIds instanceof List<?> ids) {
                ids.forEach(id -> optionIds.add(UUID.fromString(id.toString())));
            }

            String textValue = value.get("textValue") == null
                    ? null
                    : value.get("textValue").toString();

            Integer ratingValue = value.get("ratingValue") == null
                    ? null
                    : ((Number) value.get("ratingValue")).intValue();

            answers.add(new Answer(
                    UUID.fromString(entry.getKey()),
                    optionIds,
                    textValue,
                    ratingValue
            ));
        }

        return new ResponseResponse(
                response.getId(),
                response.getQuestionnaireId(),
                response.getSubmittedAt(),
                response.getUpdatedAt(),
                answers
        );
    }

    public record Answer(
            UUID questionId,
            List<UUID> optionIds,
            String textValue,
            Integer ratingValue
    ) {
    }
}
