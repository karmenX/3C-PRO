package com.threecpro.backend.developer;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class DeveloperDtos {

    private DeveloperDtos() {
    }

    public record CreateDeveloperRequest(
            @JsonProperty("user_expertise_level")
            @NotBlank(message = "user_expertise_level is required")
            @Pattern(
                    regexp = "^(?i)(novice|intermediate|advanced)$",
                    message = "user_expertise_level must be one of: novice, intermediate, advanced"
            )
            String userExpertiseLevel,

            @JsonProperty("extension_version")
            @Size(max = 20, message = "extension_version must be at most 20 characters")
            String extensionVersion
    ) {
    }

    public record CreateDeveloperResponse(
            @JsonProperty("user_id")
            Integer userId
    ) {
    }

    public record UpdateDeveloperRequest(
            @JsonProperty("user_expertise_level")
            @Pattern(
                    regexp = "^(?i)(novice|intermediate|advanced)$",
                    message = "user_expertise_level must be one of: novice, intermediate, advanced"
            )
            String userExpertiseLevel,

            @JsonProperty("extension_version")
            @Size(max = 20, message = "extension_version must be at most 20 characters")
            String extensionVersion
    ) {
    }

    public record DeveloperResponse(
            @JsonProperty("user_id")
            Integer userId,

            @JsonProperty("user_expertise_level")
            String userExpertiseLevel,

            @JsonProperty("extension_version")
            String extensionVersion,

            @JsonProperty("created_at")
            LocalDateTime createdAt
    ) {
        public static DeveloperResponse from(Developer developer) {
            return new DeveloperResponse(
                    developer.getUserId(),
                    developer.getUserExpertiseLevel(),
                    developer.getExtensionVersion(),
                    developer.getCreatedAt()
            );
        }
    }
}
