package com.esprit.MS3.service;

import com.esprit.MS3.entity.*;
import com.esprit.MS3.repository.EscalationRepository;
import com.esprit.MS3.repository.SLAInstanceRepository;
import com.esprit.MS3.repository.SLARuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SLAService {
    private final EscalationRepository escalationRepository;

    private final SLARuleRepository slaRuleRepository;
    private final SLAInstanceRepository slaInstanceRepository;

    public SLAInstance initializeSLA(Long ticketId, String priorityLevel) {

        SLARule rule = slaRuleRepository.findByPriorityLevel(priorityLevel);

        if (rule == null) {
            throw new RuntimeException("No SLA rule found for priority " + priorityLevel);
        }

        LocalDateTime start = LocalDateTime.now();
        LocalDateTime deadline = start.plusMinutes(rule.getResolutionTimeMinutes());

        SLAInstance instance = SLAInstance.builder()
                .ticketId(ticketId)
                .priorityLevel(priorityLevel)
                .startTime(start)
                .deadline(deadline)
                .status(SLAStatus.ACTIVE)
                .riskLevel(RiskLevel.LOW)
                .build();

        return slaInstanceRepository.save(instance);
    }

    public List<SLAInstance> getAll() {
        return slaInstanceRepository.findAll();
    }
    public void evaluateSLA(SLAInstance instance) {

        if (instance.getStatus() == SLAStatus.BREACHED
                || instance.getStatus() == SLAStatus.COMPLETED) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime deadline = instance.getDeadline();

        // Deadline dépassée
        if (now.isAfter(deadline)) {
            instance.setStatus(SLAStatus.BREACHED);
            instance.setRiskLevel(RiskLevel.HIGH);
            triggerEscalation(instance, 3);
            return;
        }

        long totalDuration = Duration.between(
                instance.getStartTime(),
                deadline
        ).toMinutes();

        if (totalDuration <= 0) return;

        long remaining = Duration.between(
                now,
                deadline
        ).toMinutes();

        double ratio = (double) remaining / totalDuration;

        if (ratio > 0.5) {
            instance.setRiskLevel(RiskLevel.LOW);
        } else if (ratio > 0.2) {
            instance.setRiskLevel(RiskLevel.MEDIUM);
            triggerEscalation(instance, 1);
        } else if (ratio > 0.1) {
            instance.setRiskLevel(RiskLevel.HIGH);
            triggerEscalation(instance, 2);
        } else {
            instance.setRiskLevel(RiskLevel.HIGH);
            triggerEscalation(instance, 3);
        }
    }

    public void evaluateAll() {
        List<SLAInstance> instances = slaInstanceRepository.findAll();
        for (SLAInstance instance : instances) {
            evaluateSLA(instance);
            slaInstanceRepository.save(instance);
        }
    }
    public SLAInstance completeSLA(Long id) {

        SLAInstance instance = slaInstanceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("SLA not found"));

        instance.setStatus(SLAStatus.COMPLETED);
        instance.setRiskLevel(RiskLevel.LOW);

        return slaInstanceRepository.save(instance);
    }
    private void triggerEscalation(SLAInstance instance, int level) {

        boolean alreadyExists = escalationRepository
                .findBySlaInstanceId(instance.getId())
                .stream()
                .anyMatch(e -> e.getLevel() == level);

        if (!alreadyExists) {
            Escalation escalation = Escalation.builder()
                    .slaInstanceId(instance.getId())
                    .level(level)
                    .triggeredAt(LocalDateTime.now())
                    .build();

            escalationRepository.save(escalation);

            System.out.println("Escalation level " + level +
                    " triggered for SLA " + instance.getId());
        }
    }
    public List<SLAInstance> getBreached() {
        return slaInstanceRepository.findByStatus(SLAStatus.BREACHED);
    }
}