package com.response.service;

import com.response.model.dto.request.AnswerRequest;
import com.response.model.dto.request.ResponseRequest;
import com.response.model.dto.response.PageResponse;
import com.response.model.dto.response.QuestionnaireResponse;
import com.response.model.dto.response.QuestionResponse;
import com.response.model.dto.response.ResponseResponse;
import com.response.model.dto.response.StatisticsResponse;
import com.response.model.entity.QuestionnaireStatus;
import com.response.model.entity.Response;
import com.response.model.exception.BadRequestException;
import com.response.model.exception.ConflictException;
import com.response.model.exception.ForbiddenException;
import com.response.model.exception.NotFoundException;
import com.response.repository.ResponseRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class ResponseService {

    private final ResponseRepository responseRepository;
    private final QuestionnaireClient questionnaireClient;
    private final RespondentIdService respondentIdService;

    public ResponseService(
            ResponseRepository responseRepository,
            QuestionnaireClient questionnaireClient,
            RespondentIdService respondentIdService
    ) {
        this.responseRepository = responseRepository;
        this.questionnaireClient = questionnaireClient;
        this.respondentIdService = respondentIdService;
    }

    public ResponseResponse getMine(UUID questionnaireId, String sub) {
        QuestionnaireResponse questionnaire =
                questionnaireClient.getPublic(questionnaireId);

        if (questionnaire.status() == QuestionnaireStatus.DRAFT) {
            throw new NotFoundException("Questionnaire not found");
        }

        Response response = findMine(questionnaireId, sub);
        return ResponseResponse.from(response);
    }

    @Transactional
    public ResponseResponse submit(
            UUID questionnaireId,
            String sub,
            ResponseRequest request
    ) {
        QuestionnaireResponse questionnaire =
                questionnaireClient.getPublic(questionnaireId);

        if (questionnaire.status() != QuestionnaireStatus.OPEN) {
            throw new ForbiddenException("Questionnaire is not open");
        }

        validate(questionnaire, request);

        String respondentId = respondentIdService.derive(sub, questionnaireId);
        if (responseRepository.findByQuestionnaireIdAndRespondentId(
                questionnaireId,
                respondentId
        ).isPresent()) {
            throw new ConflictException("Questionnaire already submitted");
        }

        Response response = new Response(
                questionnaireId,
                respondentId,
                toAnswerMap(request.answers())
        );

        try {
            return ResponseResponse.from(responseRepository.saveAndFlush(response));
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException("Questionnaire already submitted");
        }
    }

    @Transactional
    public ResponseResponse edit(
            UUID questionnaireId,
            String sub,
            ResponseRequest request
    ) {
        QuestionnaireResponse questionnaire =
                questionnaireClient.getPublic(questionnaireId);

        if (questionnaire.status() != QuestionnaireStatus.OPEN
                || !Boolean.TRUE.equals(questionnaire.responseEditing())) {
            throw new ForbiddenException("Response editing is not allowed");
        }

        validate(questionnaire, request);

        Response response = findMine(questionnaireId, sub);
        response.replaceAnswers(toAnswerMap(request.answers()));
        return ResponseResponse.from(responseRepository.saveAndFlush(response));
    }

    public StatisticsResponse statistics(
            UUID questionnaireId,
            String sub,
            String email
    ) {
        QuestionnaireResponse questionnaire =
                requireOwner(questionnaireId, sub, email);

        List<Response> responses = responseRepository
                .findByQuestionnaireId(
                        questionnaireId,
                        Pageable.unpaged()
                )
                .getContent();
        long responseCount =
                responseRepository.countByQuestionnaireId(questionnaireId);

        List<StatisticsResponse.QuestionStatistics> questionStatistics =
                new ArrayList<>();

        for (QuestionResponse question :
                questionnaire.questions() == null
                        ? List.<QuestionResponse>of()
                        : questionnaire.questions()) {
            questionStatistics.add(buildStatistics(question, responses));
        }

        return new StatisticsResponse(
                questionnaireId,
                responseCount,
                questionStatistics
        );
    }

    public PageResponse individualResponses(
            UUID questionnaireId,
            int page,
            int size,
            String sub,
            String email
    ) {
        requireOwner(questionnaireId, sub, email);

        int safePage = Math.max(page, 0);
        int safeSize = Math.max(1, Math.min(size, 100));
        Page<Response> responsePage = responseRepository.findByQuestionnaireId(
                questionnaireId,
                PageRequest.of(
                        safePage,
                        safeSize,
                        Sort.by(Sort.Direction.DESC, "submittedAt")
                )
        );

        List<ResponseResponse> responses = responsePage.getContent().stream()
                .map(ResponseResponse::from)
                .toList();

        return new PageResponse(
                responsePage.getNumber(),
                responsePage.getSize(),
                responsePage.getTotalElements(),
                responsePage.getTotalPages(),
                responses
        );
    }

    @Transactional
    public void deleteByQuestionnaireId(UUID questionnaireId) {
        responseRepository.deleteByQuestionnaireId(questionnaireId);
    }

    private Response findMine(UUID questionnaireId, String sub) {
        String respondentId = respondentIdService.derive(sub, questionnaireId);
        return responseRepository
                .findByQuestionnaireIdAndRespondentId(
                        questionnaireId,
                        respondentId
                )
                .orElseThrow(() -> new NotFoundException("Response not found"));
    }

    private QuestionnaireResponse requireOwner(
            UUID questionnaireId,
            String sub,
            String email
    ) {
        QuestionnaireResponse questionnaire =
                questionnaireClient.getOwned(questionnaireId, sub, email);
        if (questionnaire == null) {
            throw new NotFoundException("Questionnaire not found");
        }
        return questionnaire;
    }

    private void validate(
            QuestionnaireResponse questionnaire,
            ResponseRequest request
    ) {
        if (request.answers() == null) {
            throw new BadRequestException("Answers are required");
        }

        Map<UUID, QuestionResponse> questions = new LinkedHashMap<>();
        for (QuestionResponse question :
                questionnaire.questions() == null
                        ? List.<QuestionResponse>of()
                        : questionnaire.questions()) {
            questions.put(question.id(), question);
        }

        Set<UUID> answeredIds = new HashSet<>();
        for (AnswerRequest answer : request.answers()) {
            if (answer.questionId() == null
                    || !questions.containsKey(answer.questionId())) {
                throw new BadRequestException("Unknown question_id");
            }
            if (!answeredIds.add(answer.questionId())) {
                throw new BadRequestException(
                        "A question cannot be answered more than once"
                );
            }
            validateAnswer(questions.get(answer.questionId()), answer);
        }

        for (QuestionResponse question : questions.values()) {
            if (question.required() && !answeredIds.contains(question.id())) {
                throw new BadRequestException(
                        "Required questions must be answered"
                );
            }
        }
    }

    private void validateAnswer(
            QuestionResponse question,
            AnswerRequest answer
    ) {
        Set<UUID> validOptionIds = new HashSet<>();
        if (question.options() != null) {
            question.options().forEach(option ->
                    validOptionIds.add(option.id())
            );
        }

        List<UUID> optionIds =
                answer.optionIds() == null ? List.of() : answer.optionIds();

        switch (question.type()) {
            case TEXT -> {
                if (answer.textValue() == null
                        || answer.textValue().isBlank()) {
                    if (question.required()) {
                        throw new BadRequestException("Text answer is required");
                    }
                } else if (answer.textValue().length() > 2000) {
                    throw new BadRequestException(
                            "Text answers cannot exceed 2000 characters"
                    );
                }
            }
            case SINGLE -> {
                if (optionIds.size() != 1) {
                    throw new BadRequestException(
                            "SINGLE questions require exactly one option"
                    );
                }
                validateOptions(optionIds, validOptionIds);
            }
            case MULTIPLE -> {
                if (question.required() && optionIds.isEmpty()) {
                    throw new BadRequestException(
                            "MULTIPLE question requires at least one option"
                    );
                }
                validateOptions(optionIds, validOptionIds);
            }
            case RATING -> {
                if (answer.ratingValue() == null
                        || question.scaleMin() == null
                        || question.scaleMax() == null
                        || answer.ratingValue() < question.scaleMin()
                        || answer.ratingValue() > question.scaleMax()) {
                    throw new BadRequestException(
                            "Rating is outside the allowed scale"
                    );
                }
            }
        }
    }

    private void validateOptions(
            List<UUID> optionIds,
            Set<UUID> validOptionIds
    ) {
        if (new HashSet<>(optionIds).size() != optionIds.size()) {
            throw new BadRequestException("Duplicate option_id");
        }
        if (!validOptionIds.containsAll(optionIds)) {
            throw new BadRequestException("Unknown option_id");
        }
    }

    private Map<String, Object> toAnswerMap(List<AnswerRequest> answers) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (AnswerRequest answer : answers) {
            Map<String, Object> value = new LinkedHashMap<>();

            if (answer.optionIds() != null) {
                value.put(
                        "optionIds",
                        answer.optionIds().stream()
                                .map(UUID::toString)
                                .toList()
                );
            }
            if (answer.textValue() != null) {
                value.put("textValue", answer.textValue());
            }
            if (answer.ratingValue() != null) {
                value.put("ratingValue", answer.ratingValue());
            }

            result.put(answer.questionId().toString(), value);
        }
        return result;
    }

    private StatisticsResponse.QuestionStatistics buildStatistics(
            QuestionResponse question,
            List<Response> responses
    ) {
        long textCount = 0;
        Map<UUID, Long> optionCounts = new LinkedHashMap<>();
        Map<Integer, Long> ratingDistribution = new LinkedHashMap<>();
        List<Integer> ratings = new ArrayList<>();

        for (Response response : responses) {
            Object rawAnswer =
                    response.getAnswers().get(question.id().toString());
            if (!(rawAnswer instanceof Map<?, ?> answer)) {
                continue;
            }

            if (answer.get("textValue") != null) {
                textCount++;
            }

            Object rawOptionIds = answer.get("optionIds");
            if (rawOptionIds instanceof List<?> optionIds) {
                for (Object optionId : optionIds) {
                    UUID id = UUID.fromString(optionId.toString());
                    optionCounts.merge(id, 1L, Long::sum);
                }
            }

            Object rawRating = answer.get("ratingValue");
            if (rawRating instanceof Number rating) {
                int value = rating.intValue();
                ratings.add(value);
                ratingDistribution.merge(value, 1L, Long::sum);
            }
        }

        if (question.options() != null) {
            for (var option : question.options()) {
                optionCounts.putIfAbsent(option.id(), 0L);
            }
        }

        Map<Integer, Long> orderedDistribution = new LinkedHashMap<>();
        ratingDistribution.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .forEach(entry ->
                        orderedDistribution.put(entry.getKey(), entry.getValue())
                );

        Double ratingAverage = ratings.isEmpty()
                ? null
                : ratings.stream()
                .mapToInt(Integer::intValue)
                .average()
                .orElseThrow();

        return new StatisticsResponse.QuestionStatistics(
                question.id(),
                question.type(),
                textCount,
                optionCounts,
                ratingAverage,
                orderedDistribution
        );
    }
}
