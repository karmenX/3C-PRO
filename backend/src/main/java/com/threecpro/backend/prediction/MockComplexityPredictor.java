package com.threecpro.backend.prediction;

import com.threecpro.backend.model.MlModel;
import com.threecpro.backend.sample.CodeFeaturesDto;
import org.springframework.stereotype.Component;

/**
 * Deterministic mock predictor for the prototype phase.
 * Replace or provide a higher-priority ComplexityPredictor bean when ml-service is integrated.
 */
@Component
public class MockComplexityPredictor implements ComplexityPredictor {

    @Override
    public Integer predict(CodeFeaturesDto features, MlModel model) {
        double raw = 1.0
                + features.loc() * 0.04
                + features.nestingLevel() * 0.55
                + features.ifCount() * 0.18
                + features.elseCount() * 0.08
                + features.forCount() * 0.35
                + features.whileCount() * 0.35
                + features.switchCount() * 0.25
                + features.andOrCount() * 0.22
                + features.ternaryCount() * 0.20
                + features.breakCount() * 0.18
                + features.pointerCount() * 0.35
                + features.recursive() * 0.85
                + features.noOfParameters() * 0.10;

        int rounded = (int) Math.round(raw);
        return Math.max(1, Math.min(10, rounded));
    }
}
