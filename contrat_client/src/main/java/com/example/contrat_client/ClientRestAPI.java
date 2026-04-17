package com.example.contrat_client;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/clients")
public class ClientRestAPI {

    @Autowired
    ClientService clientService;

    @Autowired
    ContratService contratService;

    @GetMapping
    public ResponseEntity<List<Client>> getAll() {
        List<Client> list = clientService.getAll();
        if (list.isEmpty()) return ResponseEntity.noContent().build();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Client> getById(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.getById(id));
    }

    @PostMapping
    public ResponseEntity<Client> create(@RequestBody Client client) {
        return new ResponseEntity<>(clientService.add(client), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Client> update(@PathVariable Long id,
                                         @RequestBody Client client) {
        return ResponseEntity.ok(clientService.update(id, client));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.delete(id));
    }

    @GetMapping("/{id}/sla-conseille")
    public ResponseEntity<String> getSlaConseille(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.getSlaConseille(id));
    }

    @GetMapping("/{id}/contrats")
    public ResponseEntity<List<Contrat>> listContratsForClient(@PathVariable Long id) {
        clientService.getById(id);
        return ResponseEntity.ok(contratService.findByClientId(id));
    }
}