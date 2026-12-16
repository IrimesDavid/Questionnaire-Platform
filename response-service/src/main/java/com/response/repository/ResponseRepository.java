package com.response.repository;

import com.response.model.entity.Response;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ResponseRepository extends JpaRepository<Response, UUID> {
    Optional<Response> findByQuestionnaireIdAndRespondentId(
            UUID questionnaireId,
            String respondentId
    );

    Page<Response> findByQuestionnaireId(UUID questionnaireId, Pageable pageable);

    long countByQuestionnaireId(UUID questionnaireId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Response r where r.questionnaireId = :questionnaireId")
    void deleteByQuestionnaireId(@Param("questionnaireId") UUID questionnaireId);
}
