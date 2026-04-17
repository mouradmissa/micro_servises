package com.esprit.MS3.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SLAInstance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long ticketId;

    private String priorityLevel;

    private LocalDateTime startTime;

    private LocalDateTime deadline;

    @Enumerated(EnumType.STRING)
    private SLAStatus status;

    @Enumerated(EnumType.STRING)
    private RiskLevel riskLevel;
}