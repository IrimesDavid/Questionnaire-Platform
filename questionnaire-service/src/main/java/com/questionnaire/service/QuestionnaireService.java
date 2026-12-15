package com.questionnaire.service;

import com.questionnaire.model.dto.request.OptionRequest;
import com.questionnaire.model.dto.request.QuestionRequest;
import com.questionnaire.model.dto.request.QuestionnaireRequest;
import com.questionnaire.model.dto.response.PublicQuestionnaireResponse;
import com.questionnaire.model.dto.response.QuestionnaireResponse;
import com.questionnaire.model.dto.response.QuestionnaireSummaryResponse;
import com.questionnaire.model.event.QuestionnaireDeletedEvent;
import com.questionnaire.model.exception.BadRequestException;
import com.questionnaire.model.exception.ConflictException;
import com.questionnaire.model.exception.NotFoundException;
import com.questionnaire.model.entity.QuestionType;
import com.questionnaire.model.entity.QuestionnaireStatus;
import com.questionnaire.model.entity.Question;
import com.questionnaire.model.entity.QuestionOption;
import com.questionnaire.model.entity.Questionnaire;
import com.questionnaire.repository.QuestionnaireRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class QuestionnaireService {

    private final QuestionnaireRepository repository;
    private final ApplicationEventPublisher eventPublisher;

    public QuestionnaireService(
            QuestionnaireRepository repository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.repository = repository;
        this.eventPublisher = eventPublisher;
    }

    public List<QuestionnaireSummaryResponse> list(String creatorSub) {
        return repository.findByCreatorSubOrderByCreatedAtDesc(creatorSub)
                .stream()
                .map(QuestionnaireSummaryResponse::from)
                .toList();
    }

    @Transactional
    public QuestionnaireResponse create(
            String creatorSub,
            String creatorEmail,
            QuestionnaireRequest request
    ) {
        Questionnaire questionnaire = new Questionnaire(
                creatorSub,
                creatorEmail,
                request.title(),
                request.description(),
                request.responseEditing()
        );

        addQuestions(questionnaire, request.questions());
        return QuestionnaireResponse.from(repository.save(questionnaire));
    }

    public QuestionnaireResponse getOwned(UUID id, String creatorSub) {
        return QuestionnaireResponse.from(findOwned(id, creatorSub));
    }

    @Transactional
    public QuestionnaireResponse replace(
            UUID id,
            String creatorSub,
            QuestionnaireRequest request
    ) {
        Questionnaire questionnaire = findOwned(id, creatorSub);

        if (questionnaire.getStatus() != QuestionnaireStatus.DRAFT) {
            throw new ConflictException("Only DRAFT questionnaires can be edited");
        }

        questionnaire.replaceContent(
                request.title(),
                request.description(),
                request.responseEditing()
        );
        addQuestions(questionnaire, request.questions());

        return QuestionnaireResponse.from(questionnaire);
    }

    @Transactional
    public QuestionnaireResponse publish(UUID id, String creatorSub) {
        Questionnaire questionnaire = findOwned(id, creatorSub);

        if (questionnaire.getStatus() != QuestionnaireStatus.DRAFT) {
            throw new ConflictException("Only DRAFT questionnaires can be published");
        }

        validateForPublish(questionnaire);
        questionnaire.publish();

        return QuestionnaireResponse.from(questionnaire);
    }

    @Transactional
    public QuestionnaireResponse close(UUID id, String creatorSub) {
        Questionnaire questionnaire = findOwned(id, creatorSub);

        if (questionnaire.getStatus() != QuestionnaireStatus.OPEN) {
            throw new ConflictException("Only OPEN questionnaires can be closed");
        }

        questionnaire.close();
        return QuestionnaireResponse.from(questionnaire);
    }

    @Transactional
    public void delete(UUID id, String creatorSub) {
        Questionnaire questionnaire = findOwned(id, creatorSub);
        repository.delete(questionnaire);
        publishDeletedEvent(questionnaire.getId());
    }

    @Transactional
    public void deleteCreatorQuestionnaires(String creatorSub) {
        List<Questionnaire> questionnaires =
                repository.findByCreatorSub(creatorSub);

        repository.deleteAll(questionnaires);

        questionnaires.forEach(questionnaire ->
                publishDeletedEvent(questionnaire.getId())
        );
    }

    public PublicQuestionnaireResponse getPublic(UUID id) {
        Questionnaire questionnaire = repository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Questionnaire not found")
                );

        if (questionnaire.getStatus() == QuestionnaireStatus.DRAFT) {
            throw new NotFoundException("Questionnaire not found");
        }

        if (questionnaire.getStatus() == QuestionnaireStatus.CLOSED) {
            return PublicQuestionnaireResponse.closed(questionnaire);
        }

        return PublicQuestionnaireResponse.open(questionnaire);
    }

    private Questionnaire findOwned(UUID id, String creatorSub) {
        return repository.findByIdAndCreatorSub(id, creatorSub)
                .orElseThrow(() ->
                        new NotFoundException("Questionnaire not found")
                );
    }

    private void addQuestions(
            Questionnaire questionnaire,
            List<QuestionRequest> requests
    ) {
        if (requests == null) {
            return;
        }

        for (int i = 0; i < requests.size(); i++) {
            QuestionRequest request = requests.get(i);
            Question question = new Question(
                    i,
                    request.type(),
                    request.text(),
                    request.required(),
                    request.scaleMin(),
                    request.scaleMax()
            );

            if (request.options() != null) {
                for (int optionIndex = 0;
                     optionIndex < request.options().size();
                     optionIndex++) {
                    OptionRequest optionRequest =
                            request.options().get(optionIndex);

                    question.addOption(new QuestionOption(
                            optionIndex,
                            optionRequest.label()
                    ));
                }
            }

            questionnaire.addQuestion(question);
        }
    }

    private void validateForPublish(Questionnaire questionnaire) {
        if (questionnaire.getQuestions().isEmpty()) {
            throw new BadRequestException(
                    "A questionnaire needs at least one question"
            );
        }

        for (Question question : questionnaire.getQuestions()) {
            if (question.getType() == QuestionType.SINGLE
                    || question.getType() == QuestionType.MULTIPLE) {
                if (question.getOptions().size() < 2) {
                    throw new BadRequestException(
                            "Choice questions need at least two options"
                    );
                }
            }

            if (question.getType() == QuestionType.RATING) {
                Integer minimum = question.getScaleMin();
                Integer maximum = question.getScaleMax();

                if (minimum == null || maximum == null || minimum >= maximum) {
                    throw new BadRequestException(
                            "Rating scale_min must be smaller than scale_max"
                    );
                }
            }
        }
    }

    private void publishDeletedEvent(UUID questionnaireId) {
        eventPublisher.publishEvent(new QuestionnaireDeletedEvent(
                UUID.randomUUID(),
                questionnaireId,
                Instant.now()
        ));
    }
}