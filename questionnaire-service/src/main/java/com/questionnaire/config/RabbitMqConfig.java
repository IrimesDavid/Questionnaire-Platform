package com.questionnaire.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMqConfig {

    public static final String EXCHANGE = "questionnaire.events";
    public static final String ROUTING_KEY = "questionnaire.deleted";

    public static final String QUEUE =
            "response-service.questionnaire-deleted";
    public static final String DEAD_LETTER_EXCHANGE =
            "questionnaire.events.dlx";
    public static final String DEAD_LETTER_QUEUE =
            "response-service.questionnaire-deleted.dlq";
    public static final String DEAD_LETTER_ROUTING_KEY =
            "questionnaire.deleted.dlq";

    @Bean
    DirectExchange questionnaireEventsExchange() {
        return new DirectExchange(EXCHANGE, true, false);
    }

    @Bean
    Queue questionnaireDeletedQueue() {
        return QueueBuilder.durable(QUEUE)
                .withArgument("x-dead-letter-exchange", DEAD_LETTER_EXCHANGE)
                .withArgument(
                        "x-dead-letter-routing-key",
                        DEAD_LETTER_ROUTING_KEY
                )
                .build();
    }

    @Bean
    Binding questionnaireDeletedBinding(
            DirectExchange questionnaireEventsExchange,
            Queue questionnaireDeletedQueue
    ) {
        return BindingBuilder.bind(questionnaireDeletedQueue)
                .to(questionnaireEventsExchange)
                .with(ROUTING_KEY);
    }

    @Bean
    DirectExchange questionnaireEventsDeadLetterExchange() {
        return new DirectExchange(DEAD_LETTER_EXCHANGE, true, false);
    }

    @Bean
    Queue questionnaireDeletedDeadLetterQueue() {
        return QueueBuilder.durable(DEAD_LETTER_QUEUE).build();
    }

    @Bean
    Binding questionnaireDeletedDeadLetterBinding(
            DirectExchange questionnaireEventsDeadLetterExchange,
            Queue questionnaireDeletedDeadLetterQueue
    ) {
        return BindingBuilder.bind(questionnaireDeletedDeadLetterQueue)
                .to(questionnaireEventsDeadLetterExchange)
                .with(DEAD_LETTER_ROUTING_KEY);
    }
}