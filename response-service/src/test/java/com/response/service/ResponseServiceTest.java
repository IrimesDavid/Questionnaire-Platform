package com.response.service;

import com.response.model.dto.request.ResponseRequest;
import com.response.model.dto.response.QuestionResponse;
import com.response.model.dto.response.QuestionnaireResponse;
import com.response.model.entity.Response;
import com.response.model.entity.QuestionType;
import com.response.model.entity.QuestionnaireStatus;
import com.response.model.event.QuestionnaireDeletedEvent;
import com.response.model.exception.BadRequestException;
import com.response.model.exception.ConflictException;
import com.response.repository.ResponseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResponseServiceTest {

    @Mock
    ResponseRepository responseRepository;

    @Mock
    QuestionnaireClient questionnaireClient;

    @Mock
    RespondentIdService respondentIdService;

    @InjectMocks
    ResponseService responseService;

    @Test
    void submitRejectsMissingRequiredAnswerBeforeCreatingResponse() {
        UUID questionnaireId = UUID.randomUUID();
        QuestionnaireResponse questionnaire = new QuestionnaireResponse(
                questionnaireId,
                "Test",
                null,
                QuestionnaireStatus.OPEN,
                false,
                List.of(new QuestionResponse(
                        UUID.randomUUID(),
                        1,
                        QuestionType.TEXT,
                        "Required question",
                        true,
                        null,
                        null,
                        List.of()
                ))
        );
        when(questionnaireClient.getPublic(questionnaireId))
                .thenReturn(questionnaire);

        assertThatThrownBy(() -> responseService.submit(
                questionnaireId,
                "respondent-1",
                new ResponseRequest(List.of())
        )).isInstanceOf(BadRequestException.class);

        verifyNoInteractions(responseRepository, respondentIdService);
    }

    @Test
    void submitRejectsAnExistingResponseForTheRespondent() {
        UUID questionnaireId = UUID.randomUUID();
        when(questionnaireClient.getPublic(questionnaireId))
                .thenReturn(new QuestionnaireResponse(
                        questionnaireId,
                        "Test",
                        null,
                        QuestionnaireStatus.OPEN,
                        false,
                        List.of()
                ));
        when(respondentIdService.derive("respondent-1", questionnaireId))
                .thenReturn("derived-respondent-id");
        when(responseRepository.findByQuestionnaireIdAndRespondentId(
                questionnaireId,
                "derived-respondent-id"
        )).thenReturn(Optional.of(new Response(
                questionnaireId,
                "derived-respondent-id",
                Map.of()
        )));

        assertThatThrownBy(() -> responseService.submit(
                questionnaireId,
                "respondent-1",
                new ResponseRequest(List.of())
        )).isInstanceOf(ConflictException.class);

        verify(responseRepository, never()).saveAndFlush(any());
    }

    @Test
    void deletedQuestionnaireEventDeletesItsResponses() {
        UUID questionnaireId = UUID.randomUUID();
        QuestionnaireDeletedListener listener =
                new QuestionnaireDeletedListener(responseService);
        QuestionnaireDeletedEvent event = new QuestionnaireDeletedEvent(
                UUID.randomUUID(),
                questionnaireId,
                Instant.now()
        );

        listener.onQuestionnaireDeleted(event);

        verify(responseRepository).deleteByQuestionnaireId(questionnaireId);
    }
}
