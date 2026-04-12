package com.tonnom.tickets.tickets.repository;

import com.tonnom.tickets.tickets.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TicketRepository extends JpaRepository<Ticket, Integer> {
    List<Ticket> findByTitle(String title);
    List<Ticket> findByPriority(String priority);
    List<Ticket> findByTeamId(String teamId);
    List<Ticket> findByAssignedUserId(String assignedUserId);
}
