package com.tonnom.tickets.tickets.runner;

import com.tonnom.tickets.tickets.Ticket;
import com.tonnom.tickets.tickets.repository.TicketRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Autowired;
import java.time.LocalDateTime;

@Component
public class DataInitializer implements ApplicationRunner {

    @Autowired
    private TicketRepository ticketRepository;

    @Override
    public void run(ApplicationArguments args) {
        Ticket t1 = new Ticket(
                "Connexion impossible",
                "Impossible de se connecter à l'application depuis ce matin.",
                "HAUTE",
                "OUVERT",
                "alice",
                LocalDateTime.now().minusDays(1)
        );
        Ticket t2 = new Ticket(
                "Erreur affichage",
                "La page d'accueil ne s'affiche pas correctement sur mobile.",
                "MOYENNE",
                "EN COURS",
                "bob",
                LocalDateTime.now().minusHours(5)
        );
        Ticket t3 = new Ticket(
                "Demande fonctionnalité",
                "Ajouter un export PDF dans le module rapports.",
                "BASSE",
                "FERME",
                "carol",
                LocalDateTime.now().minusDays(2)
        );
        ticketRepository.save(t1);
        ticketRepository.save(t2);
        ticketRepository.save(t3);
        System.out.println("Tickets de test insérés : " + ticketRepository.count());
    }
}

