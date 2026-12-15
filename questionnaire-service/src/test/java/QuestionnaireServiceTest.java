import com.questionnaire.model.entity.Questionnaire;
import com.questionnaire.model.event.QuestionnaireDeletedEvent;
import com.questionnaire.model.exception.BadRequestException;
import com.questionnaire.repository.QuestionnaireRepository;
import com.questionnaire.service.QuestionnaireService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.AssertionsForClassTypes.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class QuestionnaireServiceTest {

    @Mock
    QuestionnaireRepository repository;

    @Mock
    ApplicationEventPublisher eventPublisher;

    @InjectMocks
    QuestionnaireService service;

    @Test
    void publishingAQuestionnaireWithoutQuestionsIsRejected() {
        UUID id = UUID.randomUUID();
        Questionnaire questionnaire = questionnaire();

        when(repository.findByIdAndCreatorSub(id, "user-1"))
                .thenReturn(Optional.of(questionnaire));

        assertThatThrownBy(() -> service.publish(id, "user-1"))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void deletingQuestionnairePublishesOneEvent() {
        UUID id = UUID.randomUUID();
        Questionnaire questionnaire = questionnaire();
        ReflectionTestUtils.setField(questionnaire, "id", id);

        when(repository.findByIdAndCreatorSub(id, "user-1"))
                .thenReturn(Optional.of(questionnaire));

        service.delete(id, "user-1");

        verify(repository).delete(questionnaire);
        verify(eventPublisher).publishEvent(
                argThat((QuestionnaireDeletedEvent event) ->
                        event.questionnaireId().equals(id)
                )
        );
    }

    private Questionnaire questionnaire() {
        return new Questionnaire(
                "user-1",
                "user@example.com",
                "Test",
                "Description",
                false
        );
    }
}
