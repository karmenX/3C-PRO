package com.threecpro.backend.ml;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "ml")
public record MLProperties(String baseUrl, String apiKey, int timeoutMs) {}