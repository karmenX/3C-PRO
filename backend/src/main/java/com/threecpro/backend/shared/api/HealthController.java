package com.threecpro.backend.shared.api;

import com.threecpro.backend.model.MlModel;
import com.threecpro.backend.model.MlModelRepository;
import com.threecpro.backend.sample.SurveySampleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;
    private final SurveySampleRepository surveySampleRepository;
    private final MlModelRepository mlModelRepository;

    public HealthController(
            JdbcTemplate jdbcTemplate,
            SurveySampleRepository surveySampleRepository,
            MlModelRepository mlModelRepository
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.surveySampleRepository = surveySampleRepository;
        this.mlModelRepository = mlModelRepository;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of(
                "status", "UP",
                "service", "3C-PRO"
        );
    }

    @GetMapping("/health/db")
    public ResponseEntity<Map<String, Object>> databaseHealth() {
        Map<String, Object> body = new LinkedHashMap<>();
        try {
            Integer ping = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            if (!Integer.valueOf(1).equals(ping)) {
                body.put("status", "DOWN");
                body.put("database", "UNEXPECTED_PING_RESULT");
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
            }

            body.put("status", "UP");
            body.put("database", "CONNECTED");

            try {
                body.put("survey_sample_count", surveySampleRepository.count());
                Optional<MlModel> activeModel = mlModelRepository.findByIsActiveTrue();
                body.put("active_model_version", activeModel.map(MlModel::getVersionId).orElse(null));
                body.put("active_model_algorithm", activeModel.map(MlModel::getAlgorithm).orElse(null));
            } catch (Exception ignored) {
                body.put("schema_ready", false);
            }

            return ResponseEntity.ok(body);
        } catch (Exception ex) {
            body.put("status", "DOWN");
            body.put("database", "UNREACHABLE");
            body.put("message", ex.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }
    }
}
