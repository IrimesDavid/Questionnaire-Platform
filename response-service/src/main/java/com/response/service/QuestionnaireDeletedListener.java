package com.response.service;

import com.response.config.RabbitMqConfig;
import com.response.model.event.QuestionnaireDeletedEvent;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class QuestionnaireDeletedListener {

    private final ResponseService responseService;

    public QuestionnaireDeletedListener(ResponseService responseService) {
        this.responseService = responseService;
    }

    @RabbitListener(queues = RabbitMqConfig.QUEUE)
    public void onQuestionnaireDeleted(QuestionnaireDeletedEvent event) {
        responseService.deleteByQuestionnaireId(event.questionnaireId());
    }
}