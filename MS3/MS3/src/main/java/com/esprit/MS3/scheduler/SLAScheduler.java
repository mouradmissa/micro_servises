package com.esprit.MS3.scheduler;

import com.esprit.MS3.service.SLAService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class SLAScheduler {

    private final SLAService slaService;

    @Scheduled(fixedRate = 10000)
    public void checkSLAs() {
        slaService.evaluateAll();
    }
}