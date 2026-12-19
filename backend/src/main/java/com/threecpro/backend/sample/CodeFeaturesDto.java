package com.threecpro.backend.sample;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CodeFeaturesDto(
        @JsonProperty("LOC")
        @JsonAlias("loc")
        @NotNull(message = "LOC is required")
        @Min(value = 0, message = "LOC must be >= 0")
        Integer loc,

        @JsonProperty("nesting_level")
        @NotNull(message = "nesting_level is required")
        @Min(value = 0, message = "nesting_level must be >= 0")
        Integer nestingLevel,

        @JsonProperty("if")
        @JsonAlias("if_count")
        @NotNull(message = "if is required")
        @Min(value = 0, message = "if must be >= 0")
        Integer ifCount,

        @JsonProperty("else")
        @JsonAlias("else_count")
        @NotNull(message = "else is required")
        @Min(value = 0, message = "else must be >= 0")
        Integer elseCount,

        @JsonProperty("for")
        @JsonAlias("for_count")
        @NotNull(message = "for is required")
        @Min(value = 0, message = "for must be >= 0")
        Integer forCount,

        @JsonProperty("while")
        @JsonAlias("while_count")
        @NotNull(message = "while is required")
        @Min(value = 0, message = "while must be >= 0")
        Integer whileCount,

        @JsonProperty("switch")
        @JsonAlias("switch_count")
        @NotNull(message = "switch is required")
        @Min(value = 0, message = "switch must be >= 0")
        Integer switchCount,

        @JsonProperty("and_or")
        @JsonAlias("and_or_count")
        @NotNull(message = "and_or is required")
        @Min(value = 0, message = "and_or must be >= 0")
        Integer andOrCount,

        @JsonProperty("ternary")
        @JsonAlias("ternary_count")
        @NotNull(message = "ternary is required")
        @Min(value = 0, message = "ternary must be >= 0")
        Integer ternaryCount,

        @JsonProperty("break")
        @JsonAlias("break_count")
        @NotNull(message = "break is required")
        @Min(value = 0, message = "break must be >= 0")
        Integer breakCount,

        @JsonProperty("pointer")
        @JsonAlias("pointer_count")
        @NotNull(message = "pointer is required")
        @Min(value = 0, message = "pointer must be >= 0")
        Integer pointerCount,

        @JsonProperty("recursive")
        @NotNull(message = "recursive is required")
        @Min(value = 0, message = "recursive must be 0 or 1")
        @Max(value = 1, message = "recursive must be 0 or 1")
        Integer recursive,

        @JsonProperty("no_of_parameters")
        @NotNull(message = "no_of_parameters is required")
        @Min(value = 0, message = "no_of_parameters must be >= 0")
        Integer noOfParameters
) {
}
