package com.threecpro.backend.sample;

import com.threecpro.backend.sample.SampleDtos.CreateSurveySampleRequest;
import com.threecpro.backend.sample.SampleDtos.SurveySampleResponse;
import com.threecpro.backend.sample.SampleDtos.TrainingDatasetResponse;
import com.threecpro.backend.sample.SampleDtos.UpdateSurveySampleRequest;
import com.threecpro.backend.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.util.List;

@Service
public class SampleService {

    private static final String SAMPLE_TYPE_SURVEY = "survey";

    private final SampleRepository sampleRepository;
    private final SurveySampleRepository surveySampleRepository;

    public SampleService(
            SampleRepository sampleRepository,
            SurveySampleRepository surveySampleRepository
    ) {
        this.sampleRepository = sampleRepository;
        this.surveySampleRepository = surveySampleRepository;
    }

    @Transactional(readOnly = true)
    public TrainingDatasetResponse getTrainingDataset() {
        List<SurveySampleResponse> samples = surveySampleRepository.findAllWithSample().stream()
                .map(ss -> SurveySampleResponse.from(ss, ss.getSample()))
                .toList();
        return new TrainingDatasetResponse(samples.size(), samples);
    }

    @Transactional(readOnly = true)
    public SurveySampleResponse getSurveySampleById(Integer sampleId) {
        SurveySample surveySample = surveySampleRepository.findWithSampleById(sampleId)
                .orElseThrow(() -> new ResourceNotFoundException("Survey sample not found with sample_id=" + sampleId));
        return SurveySampleResponse.from(surveySample, surveySample.getSample());
    }

    @Transactional
    public SurveySampleResponse createSurveySample(CreateSurveySampleRequest request) {
        Sample sample = new Sample();
        sample.setSampleType(SAMPLE_TYPE_SURVEY);
        sample.applyFeatures(request.features());
        Sample savedSample = sampleRepository.saveAndFlush(sample);

        SurveySample surveySample = new SurveySample(
                savedSample.getSampleId(),
                request.questionNo().trim(),
                request.mystery(),
                request.result().setScale(2, RoundingMode.HALF_UP)
        );
        SurveySample savedSurvey = surveySampleRepository.save(surveySample);
        return SurveySampleResponse.from(savedSurvey, savedSample);
    }

    @Transactional
    public SurveySampleResponse updateSurveySample(Integer sampleId, UpdateSurveySampleRequest request) {
        SurveySample surveySample = surveySampleRepository.findWithSampleById(sampleId)
                .orElseThrow(() -> new ResourceNotFoundException("Survey sample not found with sample_id=" + sampleId));
        Sample sample = surveySample.getSample();

        if (request.mystery() != null) {
            surveySample.setMystery(request.mystery());
        }
        if (request.result() != null) {
            surveySample.setResult(request.result().setScale(2, RoundingMode.HALF_UP));
        }
        if (request.features() != null) {
            sample.applyFeatures(request.features());
            sampleRepository.save(sample);
        }

        SurveySample updated = surveySampleRepository.save(surveySample);
        return SurveySampleResponse.from(updated, sample);
    }
}
