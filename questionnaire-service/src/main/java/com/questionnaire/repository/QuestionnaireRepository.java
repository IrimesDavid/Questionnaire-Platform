package com.questionnaire.repository;


import com.questionnaire.model.entity.Questionnaire;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface QuestionnaireRepository extends JpaRepository<Questionnaire, UUID> {

    @EntityGraph(attributePaths = {"questions", "questions.options"})
    Optional<Questionnaire> findByIdAndCreatorSub(UUID id, String creatorSub);

    @EntityGraph(attributePaths = {"questions", "questions.options"})
    Optional<Questionnaire> findById(UUID id);

    List<Questionnaire> findByCreatorSubOrderByCreatedAtDesc(String creatorSub);

    List<Questionnaire> findByCreatorSub(String creatorSub);
}