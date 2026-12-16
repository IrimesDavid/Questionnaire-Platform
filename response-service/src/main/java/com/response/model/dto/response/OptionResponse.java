package com.response.model.dto.response;

import java.util.UUID;

public record OptionResponse(UUID id, int position, String label) {
}
