package com.example.contrat_client;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
@Repository
public interface ContratRepository extends JpaRepository<Contrat, Long> {
    List<Contrat> findByNameContaining(String name);

    List<Contrat> findByClient_Id(Long clientId);
}