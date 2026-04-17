package com.esprit.MS3.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SLARule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String priorityLevel;

    private int responseTimeMinutes;

    private int resolutionTimeMinutes;
}