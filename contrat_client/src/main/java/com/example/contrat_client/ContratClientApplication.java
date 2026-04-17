package com.example.contrat_client;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.context.annotation.Bean;

@EnableDiscoveryClient
@SpringBootApplication
public class ContratClientApplication {

    public static void main(String[] args) {
        SpringApplication.run(ContratClientApplication.class, args);
    }

    @Bean
    CommandLineRunner initData(ClientRepository clientRepo,
                               ContratRepository contratRepo) {
        return args -> {
            if (clientRepo.count() == 0) {
                Client c1 = clientRepo.save(new Client("GOLD", 1));
                Client c2 = clientRepo.save(new Client("SILVER", 4));
                Client c3 = clientRepo.save(new Client("BRONZE", 8));

                contratRepo.save(new Contrat("Contrat-Premium-2025", c1));
                contratRepo.save(new Contrat("Contrat-Standard-2025", c2));
                contratRepo.save(new Contrat("Contrat-Basic-2025", c3));

                System.out.println("MS4 - Donnees initialisees !");
            } else {
                System.out.println("MS4 - Donnees deja existantes, skip.");
            }
        };
    }
}