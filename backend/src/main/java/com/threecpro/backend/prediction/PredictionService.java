package com.threecpro.backend.prediction;

import com.threecpro.backend.model.MlModel;
import com.threecpro.backend.model.MlModelService;
import com.threecpro.backend.prediction.PredictionDtos.PredictionRequest;
import com.threecpro.backend.prediction.PredictionDtos.PredictionResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class PredictionService {

    private final MlModelService mlModelService;
    private final ComplexityPredictor complexityPredictor;

    public PredictionService(
            MlModelService mlModelService,
            ComplexityPredictor complexityPredictor
    ) {
        this.mlModelService = mlModelService;
        this.complexityPredictor = complexityPredictor;
    }

    @Transactional(readOnly = true)
    public PredictionResponse predict(PredictionRequest request) {
        Integer requestedVersionId = request.mlModel() != null ? request.mlModel().versionId() : null;
        MlModel model = requestedVersionId != null
                ? mlModelService.findModelEntityByVersion(requestedVersionId)
                : mlModelService.findActiveModelEntity();

        BigDecimal score = complexityPredictor.predict(request.features(), model);
        return new PredictionResponse(score, model.getVersionId(), model.getAlgorithm());
    }
}
