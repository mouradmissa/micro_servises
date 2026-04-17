package com.esprit.MS3.controller;

import com.esprit.MS3.entity.SLARule;
import com.esprit.MS3.repository.SLARuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/sla-rules")
@RequiredArgsConstructor
public class SLARuleController {

    private final SLARuleRepository slaRuleRepository;

    @PostMapping
    public SLARule create(@RequestBody SLARule rule) {
        return slaRuleRepository.save(rule);
    }

    @GetMapping
    public List<SLARule> getAll() {
        return slaRuleRepository.findAll();
    }
}