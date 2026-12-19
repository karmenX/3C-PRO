package com.threecpro.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "TRAINED_ON")
public class TrainedOn {

    @EmbeddedId
    private TrainedOnId id;

    @Column(name = "weight", nullable = false, precision = 5, scale = 4)
    private BigDecimal weight;

    @Column(name = "target_value", nullable = false, precision = 4, scale = 2)
    private BigDecimal targetValue;

    public TrainedOn() {
    }

    public TrainedOn(TrainedOnId id, BigDecimal weight, BigDecimal targetValue) {
        this.id = id;
        this.weight = weight;
        this.targetValue = targetValue;
    }

    public TrainedOnId getId() {
        return id;
    }

    public BigDecimal getWeight() {
        return weight;
    }

    public void setWeight(BigDecimal weight) {
        this.weight = weight;
    }

    public BigDecimal getTargetValue() {
        return targetValue;
    }

    public void setTargetValue(BigDecimal targetValue) {
        this.targetValue = targetValue;
    }
}
