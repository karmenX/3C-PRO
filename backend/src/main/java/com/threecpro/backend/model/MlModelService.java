package com.threecpro.backend.model;

import com.threecpro.backend.model.ModelDtos.CreateModelRequest;
import com.threecpro.backend.model.ModelDtos.ModelResponse;
import com.threecpro.backend.model.ModelDtos.UpdateModelRequest;
import com.threecpro.backend.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MlModelService {

    private final MlModelRepository mlModelRepository;

    public MlModelService(MlModelRepository mlModelRepository) {
        this.mlModelRepository = mlModelRepository;
    }

    @Transactional(readOnly = true)
    public List<ModelResponse> getAllModels() {
        return mlModelRepository.findAllByOrderByVersionIdAsc().stream()
                .map(ModelResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public MlModel findActiveModelEntity() {
        return mlModelRepository.findByIsActiveTrue()
                .orElseThrow(() -> new ResourceNotFoundException("No active ML model is currently configured."));
    }

    @Transactional(readOnly = true)
    public MlModel findModelEntityByVersion(Integer versionId) {
        return mlModelRepository.findById(versionId)
                .orElseThrow(() -> new ResourceNotFoundException("ML model not found with version_id=" + versionId));
    }

    @Transactional(readOnly = true)
    public ModelResponse getActiveModel() {
        return ModelResponse.from(findActiveModelEntity());
    }

    @Transactional(readOnly = true)
    public ModelResponse getModelByVersion(Integer versionId) {
        return ModelResponse.from(findModelEntityByVersion(versionId));
    }

    @Transactional
    public ModelResponse createModel(CreateModelRequest request) {
        if (request.previousVersionId() != null && !mlModelRepository.existsById(request.previousVersionId())) {
            throw new ResourceNotFoundException(
                    "Previous ML model not found with version_id=" + request.previousVersionId()
            );
        }

        boolean shouldActivate = Boolean.TRUE.equals(request.activate());
        if (shouldActivate) {
            // Deactivate and flush first to satisfy UX_MODEL_SINGLE_ACTIVE filtered unique index.
            mlModelRepository.deactivateAllModels();
        }

        MlModel model = new MlModel();
        model.setAlgorithm(request.algorithm().trim());
        model.setNSamples(request.nSamples());
        model.setModelPath(request.modelPath().trim());
        model.setSnapshotPath(request.snapshotPath().trim());
        model.setMetadataPath(request.metadataPath().trim());
        model.setPreviousVersionId(request.previousVersionId());
        model.setIsActive(shouldActivate);

        return ModelResponse.from(mlModelRepository.saveAndFlush(model));
    }

    @Transactional
    public ModelResponse setActiveModel(Integer versionId) {
        if (!mlModelRepository.existsById(versionId)) {
            throw new ResourceNotFoundException("ML model not found with version_id=" + versionId);
        }

        // Deactivate and flush before loading target so clearAutomatically=true won't detach it.
        mlModelRepository.deactivateAllModels();

        MlModel target = findModelEntityByVersion(versionId);
        target.setIsActive(true);
        return ModelResponse.from(mlModelRepository.saveAndFlush(target));
    }

    @Transactional
    public ModelResponse updateModelMetadata(Integer versionId, UpdateModelRequest request) {
        MlModel model = findModelEntityByVersion(versionId);
        if (request.algorithm() != null) {
            if (request.algorithm().isBlank()) {
                throw new IllegalArgumentException("algorithm must not be blank.");
            }
            model.setAlgorithm(request.algorithm().trim());
        }
        if (request.nSamples() != null) {
            model.setNSamples(request.nSamples());
        }
        if (request.modelPath() != null) {
            if (request.modelPath().isBlank()) {
                throw new IllegalArgumentException("model_path must not be blank.");
            }
            model.setModelPath(request.modelPath().trim());
        }
        if (request.snapshotPath() != null) {
            if (request.snapshotPath().isBlank()) {
                throw new IllegalArgumentException("snapshot_path must not be blank.");
            }
            model.setSnapshotPath(request.snapshotPath().trim());
        }
        if (request.metadataPath() != null) {
            if (request.metadataPath().isBlank()) {
                throw new IllegalArgumentException("metadata_path must not be blank.");
            }
            model.setMetadataPath(request.metadataPath().trim());
        }
        return ModelResponse.from(mlModelRepository.save(model));
    }
}
