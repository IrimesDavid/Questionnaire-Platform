package com.questionnaire.controller;

import com.questionnaire.model.dto.request.QuestionnaireRequest;
import com.questionnaire.model.dto.response.PublicQuestionnaireResponse;
import com.questionnaire.model.dto.response.QuestionnaireResponse;
import com.questionnaire.model.dto.response.QuestionnaireSummaryResponse;
import com.questionnaire.service.QuestionnaireService;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
public class QuestionnaireController {

    private final QuestionnaireService service;

    public QuestionnaireController(QuestionnaireService service) {
        this.service = service;
    }

    @GetMapping("/api/questionnaires")
    public List<QuestionnaireSummaryResponse> list(
            @RequestHeader("X-User-Sub") String creatorSub
    ) {
        return service.list(creatorSub);
    }

    @PostMapping("/api/questionnaires")
    public ResponseEntity<QuestionnaireResponse> create(
            @RequestHeader("X-User-Sub") String creatorSub,
            @RequestHeader("X-User-Email") String creatorEmail,
            @Valid @RequestBody QuestionnaireRequest request
    ) {
        QuestionnaireResponse response =
                service.create(creatorSub, creatorEmail, request);

        return ResponseEntity
                .created(URI.create("/api/questionnaires/" + response.id()))
                .body(response);
    }

    @GetMapping("/api/questionnaires/{id}")
    public QuestionnaireResponse get(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String creatorSub
    ) {
        return service.getOwned(id, creatorSub);
    }

    @PutMapping("/api/questionnaires/{id}")
    public QuestionnaireResponse replace(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String creatorSub,
            @Valid @RequestBody QuestionnaireRequest request
    ) {
        return service.replace(id, creatorSub, request);
    }

    @PostMapping("/api/questionnaires/{id}/publish")
    public QuestionnaireResponse publish(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String creatorSub
    ) {
        return service.publish(id, creatorSub);
    }

    @PostMapping("/api/questionnaires/{id}/close")
    public QuestionnaireResponse close(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String creatorSub
    ) {
        return service.close(id, creatorSub);
    }

    @DeleteMapping("/api/questionnaires/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            @RequestHeader("X-User-Sub") String creatorSub
    ) {
        service.delete(id, creatorSub);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/creators/me")
    public ResponseEntity<Void> deleteCreator(
            @RequestHeader("X-User-Sub") String creatorSub
    ) {
        service.deleteCreatorQuestionnaires(creatorSub);
        return ResponseEntity.noContent().build();
    }

    @SecurityRequirements() // override global requirement to not show a lock icon in Swagger UI
    @GetMapping("/api/public/questionnaires/{id}")
    public PublicQuestionnaireResponse getPublic(@PathVariable UUID id) {
        return service.getPublic(id);
    }
}