package com.esprit.MS3.repository;

import com.esprit.MS3.entity.SLARule;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SLARuleRepository extends JpaRepository<SLARule, Long> {
    SLARule findByPriorityLevel(String priorityLevel);
}