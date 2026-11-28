package com.example.funeral_collection_system.config;

import com.example.funeral_collection_system.service.payment.HubtelProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
@EnableConfigurationProperties(HubtelProperties.class)
public class HubtelPaymentConfiguration {

    @Bean
    RestClient hubtelRestClient(RestClient.Builder builder) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(5_000);
        requestFactory.setReadTimeout(12_000);
        return builder.requestFactory(requestFactory).build();
    }
}
