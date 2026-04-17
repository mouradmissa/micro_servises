package com.example.contrat_client;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ContratService {

    @Autowired
    ContratRepository contratRepository;

    public List<Contrat> getAll() {
        return contratRepository.findAll();
    }

    public List<Contrat> findByClientId(Long clientId) {
        return contratRepository.findByClient_Id(clientId);
    }

    public Contrat getById(Long id) {
        return contratRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Contrat non trouvé : " + id));
    }

    public Contrat add(Contrat contrat) {
        return contratRepository.save(contrat);
    }

    public Contrat update(Long id, Contrat contrat) {
        contrat.setId(id);
        return contratRepository.save(contrat);
    }

    public String delete(Long id) {
        contratRepository.deleteById(id);
        return "Contrat " + id + " supprimé";
    }
}