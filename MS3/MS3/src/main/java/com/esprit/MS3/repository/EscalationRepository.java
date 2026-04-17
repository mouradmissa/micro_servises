package com.esprit.MS3.repository;

import com.esprit.MS3.entity.Escalation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EscalationRepository extends JpaRepository<Escalation, Long> {

    List<Escalation> findBySlaInstanceId(Long slaInstanceId);
}