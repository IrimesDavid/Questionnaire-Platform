package com.response.controller;

import com.response.model.dto.request.ResponseRequest;
import com.response.model.dto.response.PageResponse;
import com.response.model.dto.response.ResponseResponse;
import com.response.model.dto.response.StatisticsResponse;
import com.response.service.ResponseService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
public class ResponseController {

    private final ResponseService service;

    public ResponseController(ResponseService service) {
        this.service = service;
    }

    @GetMapping("/api/responses/{id}")
    public ResponseResponse get(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String sub
    ) {
        return service.getMine(id, sub);
    }

    @PostMapping("/api/responses/{id}")
    public ResponseEntity<ResponseResponse> submit(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String sub,
            @Valid @RequestBody ResponseRequest request
    ) {
        return ResponseEntity
                .status(201)
                .body(service.submit(id, sub, request));
    }

    @PutMapping("/api/responses/{id}")
    public ResponseResponse edit(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String sub,
            @Valid @RequestBody ResponseRequest request
    ) {
        return service.edit(id, sub, request);
    }

    @GetMapping("/api/results/{questionnaireId}/statistics")
    public StatisticsResponse statistics(
            @PathVariable UUID questionnaireId,
            @RequestHeader("X-User-Sub") String sub,
            @RequestHeader("X-User-Email") String email
    ) {
        return service.statistics(questionnaireId, sub, email);
    }

    @GetMapping("/api/results/{questionnaireId}/responses")
    public PageResponse responses(
            @PathVariable UUID questionnaireId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestHeader("X-User-Sub") String sub,
            @RequestHeader("X-User-Email") String email
    ) {
        return service.individualResponses(
                questionnaireId,
                page,
                size,
                sub,
                email
        );
    }
}
