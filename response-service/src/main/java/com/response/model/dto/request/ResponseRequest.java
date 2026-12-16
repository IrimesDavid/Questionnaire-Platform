package com.response.model.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ResponseRequest(
        @NotNull @Valid List<AnswerRequest> answers
) {
}
