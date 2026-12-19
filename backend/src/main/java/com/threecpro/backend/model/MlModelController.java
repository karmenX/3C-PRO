package com.threecpro.backend.model;

import com.threecpro.backend.model.ModelDtos.CreateModelRequest;
import com.threecpro.backend.model.ModelDtos.ModelResponse;
import com.threecpro.backend.model.ModelDtos.UpdateModelRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/models")
public class MlModelController {

    private final MlModelService mlModelService;

    public MlModelController(MlModelService mlModelService) {
        this.mlModelService = mlModelService;
    }

    @GetMapping
    public List<ModelResponse> getAllModels() {
        return mlModelService.getAllModels();
    }

    @GetMapping("/active")
    public ModelResponse getActiveModel() {
        return mlModelService.getActiveModel();
    }

    @GetMapping("/{versionId}")
    public ModelResponse getModel(@PathVariable Integer versionId) {
        return mlModelService.getModelByVersion(versionId);
    }

    @PostMapping
    public ResponseEntity<ModelResponse> createModel(
            @Valid @RequestBody CreateModelRequest request
    ) {
        ModelResponse response = mlModelService.createModel(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{versionId}/activate")
    public ModelResponse activateModel(@PathVariable Integer versionId) {
        return mlModelService.setActiveModel(versionId);
    }

    @PatchMapping("/{versionId}")
    public ModelResponse updateModelMetadata(
            @PathVariable Integer versionId,
            @Valid @RequestBody UpdateModelRequest request
    ) {
        return mlModelService.updateModelMetadata(versionId, request);
    }
}
