package com.esprit.MS3.repository;

import com.esprit.MS3.entity.SLAInstance;
import com.esprit.MS3.entity.SLAStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SLAInstanceRepository extends JpaRepository<SLAInstance, Long> {

    List<SLAInstance> findByStatus(SLAStatus status);}