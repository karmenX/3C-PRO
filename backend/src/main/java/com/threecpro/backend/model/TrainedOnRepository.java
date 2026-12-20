package com.threecpro.backend.model;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TrainedOnRepository extends JpaRepository<TrainedOn, TrainedOnId> {

    List<TrainedOn> findByIdVersionId(Integer versionId);
}
