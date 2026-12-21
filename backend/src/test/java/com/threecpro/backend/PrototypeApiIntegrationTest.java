package com.threecpro.backend;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import com.threecpro.backend.ml.MLClient;
import com.threecpro.backend.ml.MLDto;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.isA;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class PrototypeApiIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    // Stub the ML VM so tests do not depend on the live service.
    @MockitoBean
    private MLClient mlClient;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(this.webApplicationContext).build();
        when(mlClient.predict(any())).thenReturn(new MLDto.PredictionResponse(
                5, 1, true, "MOCK ML", 0, "MOCK ML: PREDICTION: 5, FUNC NO: 1"));
    }

    @Test
    void healthEndpointsRespondWithExpectedContract() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("3C-PRO"));

        mockMvc.perform(get("/api/health/db"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("CONNECTED"));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"/api/users\"")))
                .andExpect(content().string(containsString("\"/api/ml/predict\"")));
    }

    @Test
    void developerCrudAndValidationFlow() throws Exception {
        MvcResult createResult = mockMvc.perform(post("/api/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "user_expertise_level": "intermediate",
                                  "extension_version": "1.0"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user_id").isNumber())
                .andReturn();

        int userId = extractIntField(createResult.getResponse().getContentAsString(), "user_id");

        mockMvc.perform(get("/api/users/{id}", userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user_id").value(userId))
                .andExpect(jsonPath("$.user_expertise_level").value("intermediate"))
                .andExpect(jsonPath("$.extension_version").value("1.0"));

        mockMvc.perform(patch("/api/users/{id}", userId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "user_expertise_level": "advanced",
                                  "extension_version": "1.1"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user_expertise_level").value("advanced"))
                .andExpect(jsonPath("$.extension_version").value("1.1"));

        mockMvc.perform(post("/api/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "user_expertise_level": "guru",
                                  "extension_version": "1.0"
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void surveyDatasetCreateReadAndUpdateFlow() throws Exception {
        MvcResult createResult = mockMvc.perform(post("/api/datasets/survey")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "question_no": "7-m",
                                  "mystery": 1,
                                  "result": 3.50,
                                  "features": {
                                    "LOC": 11,
                                    "nesting_level": 2,
                                    "if": 1,
                                    "else": 0,
                                    "for": 1,
                                    "while": 0,
                                    "switch": 0,
                                    "and_or": 2,
                                    "ternary": 0,
                                    "break": 0,
                                    "pointer": 0,
                                    "recursive": 0,
                                    "no_of_parameters": 4
                                  }
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.question_no").value("7-m"))
                .andExpect(jsonPath("$.mystery").value(1))
                .andExpect(jsonPath("$.result").value(3.5))
                .andExpect(jsonPath("$.features.LOC").value(11))
                .andReturn();

        int sampleId = extractIntField(createResult.getResponse().getContentAsString(), "sample_id");

        mockMvc.perform(get("/api/datasets/training"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.samples[?(@.question_no == '7-m')].mystery").value(1));

        mockMvc.perform(patch("/api/datasets/survey/{sampleId}", sampleId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "mystery": 0,
                                  "result": 4.25
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mystery").value(0))
                .andExpect(jsonPath("$.result").value(4.25));
    }

    @Test
    void modelLifecycleAndPredictionFlow() throws Exception {
        MvcResult v1Result = mockMvc.perform(post("/api/models")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "algorithm": "mockmlmodel",
                                  "n_samples": 60,
                                  "model_path": "models/mock_v1.pkl",
                                  "snapshot_path": "snapshots/survey_v1.csv",
                                  "metadata_path": "metadata/mock_v1.json",
                                  "activate": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.is_active").value(true))
                .andReturn();

        int v1Id = extractIntField(v1Result.getResponse().getContentAsString(), "version_id");

        MvcResult v2Result = mockMvc.perform(post("/api/models")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "algorithm": "SVR",
                                  "n_samples": 120,
                                  "model_path": "models/svr_v2.pkl",
                                  "snapshot_path": "snapshots/survey_v2.csv",
                                  "metadata_path": "metadata/svr_v2.json",
                                  "previous_version_id": %d,
                                  "activate": true
                                }
                                """.formatted(v1Id)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.is_active").value(true))
                .andReturn();

        int v2Id = extractIntField(v2Result.getResponse().getContentAsString(), "version_id");

        mockMvc.perform(get("/api/models/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version_id").value(v2Id))
                .andExpect(jsonPath("$.algorithm").value("SVR"));

        mockMvc.perform(get("/api/models/{id}", v1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.is_active").value(false));

        mockMvc.perform(patch("/api/models/{id}", v2Id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "n_samples": 125
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.n_samples").value(125));

        // Predict via the ML VM (stubbed MLClient)
        mockMvc.perform(post("/api/ml/predict")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "features": {
                                    "LOC": 20,
                                    "nesting_level": 5,
                                    "if": 5,
                                    "else": 1,
                                    "for": 4,
                                    "while": 0,
                                    "switch": 0,
                                    "and_or": 2,
                                    "ternary": 0,
                                    "break": 0,
                                    "pointer": 0,
                                    "recursive": 0,
                                    "no_of_parameters": 4
                                  }
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prediction").value(isA(Integer.class)))
                .andExpect(jsonPath("$.prediction").value(greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.prediction").value(lessThanOrEqualTo(10)))
                .andExpect(jsonPath("$.func_no").value(1))
                .andExpect(jsonPath("$.mock").value(true))
                .andExpect(jsonPath("$.model").value("MOCK ML"))
                .andExpect(jsonPath("$.version_id").value(0))
                .andExpect(jsonPath("$.output").value("MOCK ML: PREDICTION: 5, FUNC NO: 1"));

        // Predict with an explicit model version (optional ml_model)
        mockMvc.perform(post("/api/ml/predict")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "features": {
                                    "LOC": 14,
                                    "nesting_level": 2,
                                    "if": 3,
                                    "else": 1,
                                    "for": 2,
                                    "while": 0,
                                    "switch": 0,
                                    "and_or": 1,
                                    "ternary": 0,
                                    "break": 0,
                                    "pointer": 0,
                                    "recursive": 0,
                                    "no_of_parameters": 4
                                  },
                                  "ml_model": {
                                    "version_id": 0
                                  }
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version_id").value(0));

        // Reactivate v1 and ensure v2 is deactivated
        mockMvc.perform(put("/api/models/{id}/activate", v1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.is_active").value(true));

        mockMvc.perform(get("/api/models/{id}", v2Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.is_active").value(false));

        // Validation: reject negative feature values
        mockMvc.perform(post("/api/ml/predict")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "features": {
                                    "LOC": -1,
                                    "nesting_level": 0,
                                    "if": 0,
                                    "else": 0,
                                    "for": 0,
                                    "while": 0,
                                    "switch": 0,
                                    "and_or": 0,
                                    "ternary": 0,
                                    "break": 0,
                                    "pointer": 0,
                                    "recursive": 0,
                                    "no_of_parameters": 0
                                  }
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    private int extractIntField(String json, String fieldName) {
        Pattern pattern = Pattern.compile("\"" + Pattern.quote(fieldName) + "\"\\s*:\\s*(\\d+)");
        Matcher matcher = pattern.matcher(json);
        assertTrue(matcher.find(), "Expected integer field '" + fieldName + "' in JSON: " + json);
        return Integer.parseInt(matcher.group(1));
    }
}
