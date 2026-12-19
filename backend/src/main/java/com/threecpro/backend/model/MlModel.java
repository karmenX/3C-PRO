package com.threecpro.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "MODEL")
public class MlModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "version_id")
    private Integer versionId;

    @Column(name = "algorithm", nullable = false, length = 100)
    private String algorithm;

    @Column(name = "n_samples", nullable = false)
    private Integer nSamples;

    @Column(name = "model_path", nullable = false, length = 500)
    private String modelPath;

    @Column(name = "snapshot_path", nullable = false, length = 500)
    private String snapshotPath;

    @Column(name = "metadata_path", nullable = false, length = 500)
    private String metadataPath;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = false;

    @Column(name = "previous_version_id")
    private Integer previousVersionId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public MlModel() {
    }

    @PrePersist
    void prePersist() {
        if (this.isActive == null) {
            this.isActive = false;
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        }
    }

    public Integer getVersionId() {
        return versionId;
    }

    public String getAlgorithm() {
        return algorithm;
    }

    public void setAlgorithm(String algorithm) {
        this.algorithm = algorithm;
    }

    public Integer getNSamples() {
        return nSamples;
    }

    public void setNSamples(Integer nSamples) {
        this.nSamples = nSamples;
    }

    public String getModelPath() {
        return modelPath;
    }

    public void setModelPath(String modelPath) {
        this.modelPath = modelPath;
    }

    public String getSnapshotPath() {
        return snapshotPath;
    }

    public void setSnapshotPath(String snapshotPath) {
        this.snapshotPath = snapshotPath;
    }

    public String getMetadataPath() {
        return metadataPath;
    }

    public void setMetadataPath(String metadataPath) {
        this.metadataPath = metadataPath;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public Integer getPreviousVersionId() {
        return previousVersionId;
    }

    public void setPreviousVersionId(Integer previousVersionId) {
        this.previousVersionId = previousVersionId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
