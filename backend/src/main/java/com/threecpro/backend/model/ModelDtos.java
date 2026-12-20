package com.threecpro.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class ModelDtos {

    private ModelDtos() {
    }

    public record CreateModelRequest(
            @JsonProperty("algorithm")
            @NotBlank(message = "algorithm is required")
            @Size(max = 100, message = "algorithm must be at most 100 characters")
            String algorithm,

            @JsonProperty("n_samples")
            @NotNull(message = "n_samples is required")
            @Min(value = 1, message = "n_samples must be >= 1")
            Integer nSamples,

            @JsonProperty("model_path")
            @NotBlank(message = "model_path is required")
            @Size(max = 500, message = "model_path must be at most 500 characters")
            String modelPath,

            @JsonProperty("snapshot_path")
            @NotBlank(message = "snapshot_path is required")
            @Size(max = 500, message = "snapshot_path must be at most 500 characters")
            String snapshotPath,

            @JsonProperty("metadata_path")
            @NotBlank(message = "metadata_path is required")
            @Size(max = 500, message = "metadata_path must be at most 500 characters")
            String metadataPath,

            @JsonProperty("previous_version_id")
            Integer previousVersionId,

            @JsonProperty("activate")
            Boolean activate
    ) {
    }

    public record UpdateModelRequest(
            @JsonProperty("algorithm")
            @Size(max = 100, message = "algorithm must be at most 100 characters")
            String algorithm,

            @JsonProperty("n_samples")
            @Min(value = 1, message = "n_samples must be >= 1")
            Integer nSamples,

            @JsonProperty("model_path")
            @Size(max = 500, message = "model_path must be at most 500 characters")
            String modelPath,

            @JsonProperty("snapshot_path")
            @Size(max = 500, message = "snapshot_path must be at most 500 characters")
            String snapshotPath,

            @JsonProperty("metadata_path")
            @Size(max = 500, message = "metadata_path must be at most 500 characters")
            String metadataPath
    ) {
    }

    public record ModelResponse(
            @JsonProperty("version_id")
            Integer versionId,

            @JsonProperty("algorithm")
            String algorithm,

            @JsonProperty("n_samples")
            Integer nSamples,

            @JsonProperty("model_path")
            String modelPath,

            @JsonProperty("snapshot_path")
            String snapshotPath,

            @JsonProperty("metadata_path")
            String metadataPath,

            @JsonProperty("is_active")
            Boolean isActive,

            @JsonProperty("previous_version_id")
            Integer previousVersionId,

            @JsonProperty("created_at")
            LocalDateTime createdAt
    ) {
        public static ModelResponse from(MlModel model) {
            return new ModelResponse(
                    model.getVersionId(),
                    model.getAlgorithm(),
                    model.getNSamples(),
                    model.getModelPath(),
                    model.getSnapshotPath(),
                    model.getMetadataPath(),
                    model.getIsActive(),
                    model.getPreviousVersionId(),
                    model.getCreatedAt()
            );
        }
    }
}
