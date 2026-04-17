package com.example.contrat_client;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.util.List;

@Entity
@Table(name = "client")
public class Client {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String slaType;
    private int responseTime;


    @JsonIgnore
    @OneToMany(mappedBy = "client", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Contrat> contrats;

    public Client() {}

    public Client(String slaType, int responseTime) {
        this.slaType = slaType;
        this.responseTime = responseTime;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlaType() { return slaType; }
    public void setSlaType(String slaType) { this.slaType = slaType; }
    public int getResponseTime() { return responseTime; }
    public void setResponseTime(int responseTime) { this.responseTime = responseTime; }
    public List<Contrat> getContrats() { return contrats; }
    public void setContrats(List<Contrat> contrats) { this.contrats = contrats; }
}