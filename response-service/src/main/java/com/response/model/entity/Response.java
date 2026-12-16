package com.response.model.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.Getter;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(
        name = "responses",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_response_questionnaire_respondent",
                columnNames = {"questionnaire_id", "respondent_id"}
        ),
        indexes = @Index(name = "idx_response_questionnaire", columnList = "questionnaire_id")
)
@Getter
public class Response {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "questionnaire_id", nullable = false)
    private UUID questionnaireId;

    @Column(name = "respondent_id", nullable = false, length = 64)
    private String respondentId;

    @Column(name = "submitted_at", nullable = false, updatable = false)
    private Instant submittedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "answers", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> answers = new LinkedHashMap<>();

    protected Response() {
    }

    public Response(
            UUID questionnaireId,
            String respondentId,
            Map<String, Object> answers
    ) {
        this.questionnaireId = questionnaireId;
        this.respondentId = respondentId;
        this.answers = answers;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        submittedAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public void replaceAnswers(Map<String, Object> newAnswers) {
        answers.clear();
        answers.putAll(newAnswers);
    }
}
