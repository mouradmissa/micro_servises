package com.esprit.MS3.config;

import com.esprit.MS3.entity.SLARule;
import com.esprit.MS3.repository.SLARuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Règles par défaut (priorités alignées sur TICKETSIT) pour que l'initialisation SLA fonctionne sans seed manuel.
 */
@Component
@RequiredArgsConstructor
public class SlaRuleDataInitializer implements ApplicationRunner {

    private final SLARuleRepository slaRuleRepository;

    @Override
    public void run(ApplicationArguments args) {
        if (slaRuleRepository.count() > 0) {
            return;
        }
        slaRuleRepository.save(SLARule.builder()
                .priorityLevel("HAUTE")
                .responseTimeMinutes(15)
                .resolutionTimeMinutes(120)
                .build());
        slaRuleRepository.save(SLARule.builder()
                .priorityLevel("MOYENNE")
                .responseTimeMinutes(60)
                .resolutionTimeMinutes(480)
                .build());
        slaRuleRepository.save(SLARule.builder()
                .priorityLevel("BASSE")
                .responseTimeMinutes(240)
                .resolutionTimeMinutes(2880)
                .build());
    }
}
