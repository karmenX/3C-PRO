package com.threecpro.backend.ml;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ml")
public class MLController {

    private final MLClient mlClient;

    public MLController(MLClient mlClient) {
        this.mlClient = mlClient;
    }

    @PostMapping("/predict")
    public MLDto.PredictionResponse predict(@RequestBody MLDto.PredictionRequest request) {
        return mlClient.predict(request.code());
    }
}