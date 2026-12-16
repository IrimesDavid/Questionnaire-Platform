package com.response.model.dto.response;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import com.response.model.entity.QuestionType;

public record StatisticsResponse(
        UUID questionnaireId,
        long responseCount,
        List<QuestionStatistics> questions
) {
    public record QuestionStatistics(
            UUID questionId,
            QuestionType type,
            long textCount,
            Map<UUID, Long> optionCounts,
            Double ratingAverage,
            Map<Integer, Long> ratingDistribution
    ) {
    }
}
