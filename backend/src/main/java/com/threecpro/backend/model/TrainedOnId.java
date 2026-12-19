package com.threecpro.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class TrainedOnId implements Serializable {

    @Column(name = "version_id")
    private Integer versionId;

    @Column(name = "sample_id")
    private Integer sampleId;

    public TrainedOnId() {
    }

    public TrainedOnId(Integer versionId, Integer sampleId) {
        this.versionId = versionId;
        this.sampleId = sampleId;
    }

    public Integer getVersionId() {
        return versionId;
    }

    public Integer getSampleId() {
        return sampleId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof TrainedOnId that)) {
            return false;
        }
        return Objects.equals(versionId, that.versionId) && Objects.equals(sampleId, that.sampleId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(versionId, sampleId);
    }
}
