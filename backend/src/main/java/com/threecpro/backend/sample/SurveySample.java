package com.threecpro.backend.sample;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "SURVEY_SAMPLE")
public class SurveySample {

    @Id
    @Column(name = "sample_id")
    private Integer sampleId;

    @Column(name = "question_no", nullable = false, unique = true, length = 20)
    private String questionNo;

    @Column(name = "mystery", nullable = false)
    private Integer mystery;

    @Column(name = "result", nullable = false, precision = 4, scale = 2)
    private BigDecimal result;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sample_id", insertable = false, updatable = false)
    private Sample sample;

    public SurveySample() {
    }

    public SurveySample(Integer sampleId, String questionNo, Integer mystery, BigDecimal result) {
        this.sampleId = sampleId;
        this.questionNo = questionNo;
        this.mystery = mystery;
        this.result = result;
    }

    public Integer getSampleId() {
        return sampleId;
    }

    public String getQuestionNo() {
        return questionNo;
    }

    public void setQuestionNo(String questionNo) {
        this.questionNo = questionNo;
    }

    public Integer getMystery() {
        return mystery;
    }

    public void setMystery(Integer mystery) {
        this.mystery = mystery;
    }

    public BigDecimal getResult() {
        return result;
    }

    public void setResult(BigDecimal result) {
        this.result = result;
    }

    public Sample getSample() {
        return sample;
    }
}
