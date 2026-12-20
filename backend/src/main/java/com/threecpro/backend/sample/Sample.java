package com.threecpro.backend.sample;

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
@Table(name = "SAMPLE")
public class Sample {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sample_id")
    private Integer sampleId;

    @Column(name = "loc", nullable = false)
    private Integer loc;

    @Column(name = "nesting_level", nullable = false)
    private Integer nestingLevel;

    @Column(name = "if_count", nullable = false)
    private Integer ifCount;

    @Column(name = "else_count", nullable = false)
    private Integer elseCount;

    @Column(name = "for_count", nullable = false)
    private Integer forCount;

    @Column(name = "while_count", nullable = false)
    private Integer whileCount;

    @Column(name = "switch_count", nullable = false)
    private Integer switchCount;

    @Column(name = "and_or_count", nullable = false)
    private Integer andOrCount;

    @Column(name = "ternary_count", nullable = false)
    private Integer ternaryCount;

    @Column(name = "break_count", nullable = false)
    private Integer breakCount;

    @Column(name = "pointer_count", nullable = false)
    private Integer pointerCount;

    @Column(name = "recursive", nullable = false)
    private Integer recursive;

    @Column(name = "no_of_parameters", nullable = false)
    private Integer noOfParameters;

    @Column(name = "sample_type", nullable = false, length = 20)
    private String sampleType;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Sample() {
    }

    @PrePersist
    void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        }
    }

    public void applyFeatures(CodeFeaturesDto features) {
        this.loc = features.loc();
        this.nestingLevel = features.nestingLevel();
        this.ifCount = features.ifCount();
        this.elseCount = features.elseCount();
        this.forCount = features.forCount();
        this.whileCount = features.whileCount();
        this.switchCount = features.switchCount();
        this.andOrCount = features.andOrCount();
        this.ternaryCount = features.ternaryCount();
        this.breakCount = features.breakCount();
        this.pointerCount = features.pointerCount();
        this.recursive = features.recursive();
        this.noOfParameters = features.noOfParameters();
    }

    public CodeFeaturesDto toFeaturesDto() {
        return new CodeFeaturesDto(
                loc,
                nestingLevel,
                ifCount,
                elseCount,
                forCount,
                whileCount,
                switchCount,
                andOrCount,
                ternaryCount,
                breakCount,
                pointerCount,
                recursive,
                noOfParameters
        );
    }

    public Integer getSampleId() {
        return sampleId;
    }

    public Integer getLoc() {
        return loc;
    }

    public Integer getNestingLevel() {
        return nestingLevel;
    }

    public Integer getIfCount() {
        return ifCount;
    }

    public Integer getElseCount() {
        return elseCount;
    }

    public Integer getForCount() {
        return forCount;
    }

    public Integer getWhileCount() {
        return whileCount;
    }

    public Integer getSwitchCount() {
        return switchCount;
    }

    public Integer getAndOrCount() {
        return andOrCount;
    }

    public Integer getTernaryCount() {
        return ternaryCount;
    }

    public Integer getBreakCount() {
        return breakCount;
    }

    public Integer getPointerCount() {
        return pointerCount;
    }

    public Integer getRecursive() {
        return recursive;
    }

    public Integer getNoOfParameters() {
        return noOfParameters;
    }

    public String getSampleType() {
        return sampleType;
    }

    public void setSampleType(String sampleType) {
        this.sampleType = sampleType;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
