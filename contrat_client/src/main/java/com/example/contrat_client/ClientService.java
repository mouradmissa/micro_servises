package com.example.contrat_client;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ClientService {

    @Autowired
    ClientRepository clientRepository;

    public List<Client> getAll() {
        return clientRepository.findAll();
    }

    public Client getById(Long id) {
        return clientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Client non trouvé : " + id));
    }

    public Client add(Client client) {
        return clientRepository.save(client);
    }

    public Client update(Long id, Client client) {
        client.setId(id);
        return clientRepository.save(client);
    }

    public String delete(Long id) {
        clientRepository.deleteById(id);
        return "Client " + id + " supprimé";
    }

    public String getSlaConseille(Long id) {
        Client client = getById(id);
        String type = client.getSlaType() != null ? client.getSlaType().trim().toUpperCase() : "";
        switch (type) {
            case "GOLD":
                return "Priorité critique – Réponse < 1h, résolution < 4h";
            case "SILVER":
                return "Priorité haute – Réponse < 4h, résolution < 24h";
            default:
                return "Priorité standard – Réponse < 8h, résolution < 48h";
        }
    }
}