package com.esprit.MS3.controller;

import com.esprit.MS3.entity.Escalation;
import com.esprit.MS3.entity.SLAInstance;
import com.esprit.MS3.repository.EscalationRepository;
import com.esprit.MS3.service.SLAService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/sla")
@RequiredArgsConstructor
public class SLAController {

    private final SLAService slaService;
    private final EscalationRepository escalationRepository;
    @PostMapping("/initialize")
    public SLAInstance initialize(
            @RequestParam Long ticketId,
            @RequestParam String priorityLevel
    ) {
        return slaService.initializeSLA(ticketId, priorityLevel);
    }

    @GetMapping
    public List<SLAInstance> getAll() {
        return slaService.getAll();
    }

    @PutMapping("/complete/{id}")
    public SLAInstance complete(@PathVariable Long id) {
        return slaService.completeSLA(id);
    }

    @GetMapping("/breached")
    public List<SLAInstance> getBreached() {
        return slaService.getBreached();
    }

    @GetMapping("/escalations/{slaId}")
    public List<Escalation> getEscalations(@PathVariable Long slaId) {
        return escalationRepository.findBySlaInstanceId(slaId);
    }
}