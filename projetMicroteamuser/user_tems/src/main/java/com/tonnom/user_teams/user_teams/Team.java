package com.tonnom.user_teams.user_teams;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@JsonIgnoreProperties(ignoreUnknown = true)
public class Team {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ElementCollection
    private List<String> skills;

    private int workload;

    // Constructeur vide
    public Team() {
    }

    // Constructeur complet
    public Team(Long id, String name, List<String> skills, int workload) {
        this.id = id;
        this.name = name;
        this.skills = skills;
        this.workload = workload;
    }

    // Getters & Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public List<String> getSkills() {
        return skills;
    }

    public void setSkills(List<String> skills) {
        this.skills = skills;
    }

    public int getWorkload() {
        return workload;
    }

    public void setWorkload(int workload) {
        this.workload = workload;
    }

    @PrePersist
    @PreUpdate
    void normalizeSkills() {
        if (skills == null) {
            skills = new ArrayList<>();
        }
    }

    @Override
    public String toString() {
        return "Team{" +
                "id=" + id +
                ", name='" + name + '\'' +
                ", skills=" + skills +
                ", workload=" + workload +
                '}';
    }
}