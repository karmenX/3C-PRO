package com.threecpro.backend.sample;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class SampleDtos {

    private SampleDtos() {
    }

    public record CreateSurveySampleRequest(
            @JsonProperty("question_no")
            @NotBlank(message = "question_no is required")
            @Size(max = 20, message = "question_no must be at most 20 characters")
            String questionNo,

            @JsonProperty("mystery")
            @NotNull(message = "mystery is required")
            @Min(value = 0, message = "mystery must be 0 or 1")
            @Max(value = 1, message = "mystery must be 0 or 1")
            Integer mystery,

            @JsonProperty("result")
            @NotNull(message = "result is required")
            @DecimalMin(value = "1.00", message = "result must be between 1.00 and 10.00")
            @DecimalMax(value = "10.00", message = "result must be between 1.00 and 10.00")
            BigDecimal result,

            @JsonProperty("features")
            @Valid
            @NotNull(message = "features is required")
            CodeFeaturesDto features
    ) {
    }

    public record UpdateSurveySampleRequest(
            @JsonProperty("mystery")
            @Min(value = 0, message = "mystery must be 0 or 1")
            @Max(value = 1, message = "mystery must be 0 or 1")
            Integer mystery,

            @JsonProperty("result")
            @DecimalMin(value = "1.00", message = "result must be between 1.00 and 10.00")
            @DecimalMax(value = "10.00", message = "result must be between 1.00 and 10.00")
            BigDecimal result,

            @JsonProperty("features")
            @Valid
            CodeFeaturesDto features
    ) {
    }

    public record SurveySampleResponse(
            @JsonProperty("sample_id")
            Integer sampleId,

            @JsonProperty("question_no")
            String questionNo,

            @JsonProperty("mystery")
            Integer mystery,

            @JsonProperty("result")
            BigDecimal result,

            @JsonProperty("features")
            CodeFeaturesDto features,

            @JsonProperty("created_at")
            LocalDateTime createdAt
    ) {
        public static SurveySampleResponse from(SurveySample surveySample, Sample sample) {
            return new SurveySampleResponse(
                    surveySample.getSampleId(),
                    surveySample.getQuestionNo(),
                    surveySample.getMystery(),
                    surveySample.getResult(),
                    sample.toFeaturesDto(),
                    sample.getCreatedAt()
            );
        }
    }

    public record TrainingDatasetResponse(
            @JsonProperty("count")
            int count,

            @JsonProperty("samples")
            List<SurveySampleResponse> samples
    ) {
    }
}
