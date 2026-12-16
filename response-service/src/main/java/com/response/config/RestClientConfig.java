package com.response.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Bean
    RestClient questionnaireRestClient(
            @Value("${questionnaire.service.url}") String questionnaireServiceUrl
    ) {
        return RestClient.builder()
                .baseUrl(questionnaireServiceUrl)
                .build();
    }
}
