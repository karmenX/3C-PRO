package com.threecpro.backend.prediction;

import com.threecpro.backend.model.MlModel;
import com.threecpro.backend.sample.CodeFeaturesDto;

import java.math.BigDecimal;

public interface ComplexityPredictor {

    BigDecimal predict(CodeFeaturesDto features, MlModel model);
}
