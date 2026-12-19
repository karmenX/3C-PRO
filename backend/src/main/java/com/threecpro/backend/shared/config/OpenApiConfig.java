package com.threecpro.backend.shared.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI threeCProOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("3C-PRO Backend API")
                        .version("0.1.0")
                        .description("Prototype REST API for Azure SQL data management, model versioning, and cognitive complexity prediction (excluding feedback)."));
    }
}
