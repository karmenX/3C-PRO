package com.threecpro.backend.sample;

import com.threecpro.backend.sample.SampleDtos.CreateSurveySampleRequest;
import com.threecpro.backend.sample.SampleDtos.SurveySampleResponse;
import com.threecpro.backend.sample.SampleDtos.TrainingDatasetResponse;
import com.threecpro.backend.sample.SampleDtos.UpdateSurveySampleRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/datasets")
public class DatasetController {

    private final SampleService sampleService;

    public DatasetController(SampleService sampleService) {
        this.sampleService = sampleService;
    }

    @GetMapping("/training")
    public TrainingDatasetResponse getTrainingDataset() {
        return sampleService.getTrainingDataset();
    }

    @GetMapping("/survey/{sampleId}")
    public SurveySampleResponse getSurveySample(@PathVariable Integer sampleId) {
        return sampleService.getSurveySampleById(sampleId);
    }

    @PostMapping("/survey")
    public ResponseEntity<SurveySampleResponse> createSurveySample(
            @Valid @RequestBody CreateSurveySampleRequest request
    ) {
        SurveySampleResponse response = sampleService.createSurveySample(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/survey/{sampleId}")
    public SurveySampleResponse updateSurveySample(
            @PathVariable Integer sampleId,
            @Valid @RequestBody UpdateSurveySampleRequest request
    ) {
        return sampleService.updateSurveySample(sampleId, request);
    }
}
