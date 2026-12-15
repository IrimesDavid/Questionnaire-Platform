package com.questionnaire.service;

import com.questionnaire.model.event.QuestionnaireDeletedEvent;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class QuestionnaireDeletedPublisher {

    public static final String EXCHANGE = "questionnaire.events";
    public static final String ROUTING_KEY = "questionnaire.deleted";

    private final RabbitTemplate rabbitTemplate;

    public QuestionnaireDeletedPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(QuestionnaireDeletedEvent event) {
        rabbitTemplate.convertAndSend(
                EXCHANGE,
                ROUTING_KEY,
                event
        );
    }
}