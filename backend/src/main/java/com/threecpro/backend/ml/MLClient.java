package com.threecpro.backend.ml;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class MLClient {

    private final RestClient restClient;

    public MLClient(RestClient mlRestClient) {
        this.restClient = mlRestClient;
    }

    public MLDto.PredictionResponse predict(MLDto.PredictionRequest request) {
        try {
            return restClient.post()
                    .uri("/predict")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(MLDto.PredictionResponse.class);
        } catch (RestClientException e) {
            throw new IllegalStateException("ML service unavailable: " + e.getMessage(), e);
        }
    }
}
