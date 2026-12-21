package com.threecpro.backend.llm;

import com.google.genai.errors.ApiException;
import com.google.genai.errors.GenAiIOException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.MediaType;

import java.util.Map;

@RestController
@RequestMapping("/api/refactor")
public class RefactorController {

    public record RefactorRequest(String code) {}

    public record RefactorResponse(String refactoredCode, String model) {}

    @PostMapping
    public ResponseEntity<?> refactor(@RequestBody RefactorRequest request) {
        try {
            String code = (request == null) ? null : request.code();
            String result = LlmService.refactor(code);
            return ResponseEntity.ok(new RefactorResponse(result, LlmService.MODEL));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", String.valueOf(e.getMessage())));
        } catch (ApiException | GenAiIOException | IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "LLM request failed: " + e.getMessage()));
        }
    }

    @PostMapping(value = "/raw", consumes = MediaType.TEXT_PLAIN_VALUE, produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> refactorRaw(@RequestBody String code) {
        try {
            return ResponseEntity.ok(LlmService.refactor(code));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        } catch (ApiException | GenAiIOException | IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body("LLM request failed: " + e.getMessage());
        }
    }
}