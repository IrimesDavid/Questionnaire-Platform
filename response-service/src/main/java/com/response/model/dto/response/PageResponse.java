package com.response.model.dto.response;

import java.util.List;

public record PageResponse(
        int page,
        int size,
        long totalElements,
        int totalPages,
        List<ResponseResponse> responses
) {
}
