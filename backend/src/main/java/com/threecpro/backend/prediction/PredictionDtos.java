package com.threecpro.backend.prediction;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.threecpro.backend.sample.CodeFeaturesDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public final class PredictionDtos {

    private PredictionDtos() {
    }

    public record ModelRef(
            @JsonProperty("version_id")
            Integer versionId
    ) {
    }

    public record PredictionRequest(
            @JsonProperty("features")
            @Valid
            @NotNull(message = "features is required")
            CodeFeaturesDto features,

            @JsonProperty("ml_model")
            ModelRef mlModel
    ) {
    }

    public record PredictionResponse(
            @JsonProperty("score")
            BigDecimal score,

            @JsonProperty("version_id")
            Integer versionId,

            @JsonProperty("active_model")
            String activeModel
    ) {
    }
}
