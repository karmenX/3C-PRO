package com.threecpro.backend.prediction;

import com.threecpro.backend.model.MlModel;
import com.threecpro.backend.sample.CodeFeaturesDto;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Deterministic mock predictor for the prototype phase.
 * Replace or provide a higher-priority ComplexityPredictor bean when ml-service is integrated.
 */
@Component
public class MockComplexityPredictor implements ComplexityPredictor {

    @Override
    public BigDecimal predict(CodeFeaturesDto features, MlModel model) {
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

        double clamped = Math.max(1.0, Math.min(10.0, raw));
        return BigDecimal.valueOf(clamped).setScale(1, RoundingMode.HALF_UP);
    }
}
