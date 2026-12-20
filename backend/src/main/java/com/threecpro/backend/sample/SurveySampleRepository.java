package com.threecpro.backend.sample;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SurveySampleRepository extends JpaRepository<SurveySample, Integer> {

    @Query("SELECT ss FROM SurveySample ss JOIN FETCH ss.sample ORDER BY ss.sampleId ASC")
    List<SurveySample> findAllWithSample();

    @Query("SELECT ss FROM SurveySample ss JOIN FETCH ss.sample WHERE ss.sampleId = :sampleId")
    Optional<SurveySample> findWithSampleById(@Param("sampleId") Integer sampleId);

    Optional<SurveySample> findByQuestionNo(String questionNo);
}
