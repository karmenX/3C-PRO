package com.threecpro.backend.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface MlModelRepository extends JpaRepository<MlModel, Integer> {

    Optional<MlModel> findByIsActiveTrue();

    List<MlModel> findAllByOrderByVersionIdAsc();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE MlModel m SET m.isActive = false WHERE m.isActive = true")
    int deactivateAllModels();
}
