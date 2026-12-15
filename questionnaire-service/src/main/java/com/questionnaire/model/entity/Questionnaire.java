package com.questionnaire.model.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(
        name = "questionnaire",
        indexes = @Index(name = "idx_questionnaire_creator_sub", columnList = "creator_sub")
)
@Getter
public class Questionnaire {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "creator_sub", nullable = false)
    private String creatorSub;

    @Column(name = "creator_email", nullable = false)
    private String creatorEmail;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "text")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuestionnaireStatus status;

    @Column(name = "response_editing", nullable = false)
    private boolean responseEditing;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "published_at")
    private Instant publishedAt;

    @OneToMany(
            mappedBy = "questionnaire",
            cascade = CascadeType.ALL,
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    @OrderBy("position ASC")
    private List<Question> questions = new ArrayList<>();

    protected Questionnaire() {
    }

    public Questionnaire(
            String creatorSub,
            String creatorEmail,
            String title,
            String description,
            boolean responseEditing
    ) {
        this.creatorSub = creatorSub;
        this.creatorEmail = creatorEmail;
        this.title = title;
        this.description = description;
        this.responseEditing = responseEditing;
        this.status = QuestionnaireStatus.DRAFT;
    }

    @PrePersist
    void initializeCreatedAt() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public void replaceContent(
            String title,
            String description,
            boolean responseEditing
    ) {
        this.title = title;
        this.description = description;
        this.responseEditing = responseEditing;
        questions.clear();
    }

    public void addQuestion(Question question) {
        questions.add(question);
        question.assignQuestionnaire(this);
    }

    public void publish() {
        status = QuestionnaireStatus.OPEN;
        publishedAt = Instant.now();
    }

    public void close() {
        status = QuestionnaireStatus.CLOSED;
    }
}