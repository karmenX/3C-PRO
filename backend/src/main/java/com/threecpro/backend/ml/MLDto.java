package com.threecpro.backend.ml;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.threecpro.backend.sample.CodeFeaturesDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public final class MLDto {
    private MLDto() {}

    /** Only extracted features are sent to the ML VM, never source code. */
    public record ModelRef(
            @JsonProperty("version_id")
            @NotNull(message = "version_id is required")
            @Min(value = 0, message = "version_id must be >= 0")
            Integer versionId
    ) {}

    /** Optional ml_model: without it the VM uses its active model. */
    public record PredictionRequest(
            @Valid @NotNull(message = "features is required") CodeFeaturesDto features,
            @JsonProperty("ml_model") @Valid ModelRef mlModel
    ) {}

    public record PredictionResponse(
            int prediction,
            @JsonProperty("func_no") int funcNo,
            boolean mock,
            String model,
            @JsonProperty("version_id") int versionId,
            String output
    ) {}
}
