package com.questionnaire.model.event;

import java.time.Instant;
import java.util.UUID;

public record QuestionnaireDeletedEvent(
        UUID eventId,
        UUID questionnaireId,
        Instant occurredAt
) {
}
