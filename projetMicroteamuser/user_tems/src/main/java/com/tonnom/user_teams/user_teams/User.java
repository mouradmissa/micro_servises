package com.tonnom.user_teams.user_teams;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "app_user")
@JsonIgnoreProperties(ignoreUnknown = true)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String email;
    private String role;

    @ElementCollection
    private List<String> skills;

    @ManyToOne
    @JoinColumn(name = "team_id")
    private Team team;

    // Constructeur vide
    public User() {
    }

    // Constructeur complet
    public User(Long id, String name, String email, String role, List<String> skills, Team team) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.skills = skills;
        this.team = team;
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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public List<String> getSkills() {
        return skills;
    }

    public void setSkills(List<String> skills) {
        this.skills = skills;
    }

    public Team getTeam() {
        return team;
    }

    public void setTeam(Team team) {
        this.team = team;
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
        return "User{" +
                "id=" + id +
                ", name='" + name + '\'' +
                ", email='" + email + '\'' +
                ", role='" + role + '\'' +
                ", skills=" + skills +
                ", team=" + (team != null ? team.getId() : null) +
                '}';
    }
}