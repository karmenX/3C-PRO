package com.threecpro.backend.prediction;

import com.threecpro.backend.model.MlModel;
import com.threecpro.backend.sample.CodeFeaturesDto;

public interface ComplexityPredictor {

    Integer predict(CodeFeaturesDto features, MlModel model);
}
