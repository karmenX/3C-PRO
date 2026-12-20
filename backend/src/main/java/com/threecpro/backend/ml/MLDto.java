package com.threecpro.backend.ml;

public final class MLDto {
    private MLDto() {}

    public record PredictionRequest(String code) {}
    public record PredictionResponse(int complexity) {}
}