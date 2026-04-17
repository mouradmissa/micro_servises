package com.tonnom.tickets.tickets.controller;

import com.tonnom.tickets.tickets.Ticket;
import com.tonnom.tickets.tickets.repository.TicketRepository;
import com.tonnom.tickets.tickets.service.TicketAssignNotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/tickets")
public class TicketController {

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private TicketAssignNotificationService ticketAssignNotificationService;

    @GetMapping
    public List<Ticket> getAllTickets() {
        return ticketRepository.findAll();
    }

    @PostMapping
    public Ticket createTicket(@RequestBody Ticket ticket) {
        if (ticket.getCreatedAt() == null) {
            ticket.setCreatedAt(LocalDateTime.now());
        }
        return ticketRepository.save(ticket);
    }

    /** Chemins litteraux avant /{id} pour eviter toute ambiguite de matching. */
    @GetMapping("/by-team/{teamId}")
    public List<Ticket> getTicketsByTeam(@PathVariable String teamId) {
        return ticketRepository.findByTeamId(teamId);
    }

    @GetMapping("/by-user/{userId}")
    public List<Ticket> getTicketsByUser(@PathVariable String userId) {
        return ticketRepository.findByAssignedUserId(userId);
    }

    /**
     * Affecte une equipe au ticket (corps JSON) — prefere par le front : pas d’ID equipe dans l’URL.
     */
    @RequestMapping(value = "/{id}/team", method = {RequestMethod.PUT, RequestMethod.POST, RequestMethod.PATCH})
    public ResponseEntity<Ticket> assignTeamWithBody(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, String> body) {
        String teamId = body != null ? body.get("teamId") : null;
        if (teamId == null || teamId.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        return assignTeamToTicket(id, teamId.trim());
    }

    /**
     * Assignation via URL (retrocompat) — service tickets uniquement.
     */
    @PostMapping("/{id}/assign-team/{teamId}")
    public ResponseEntity<Ticket> assignTeam(
            @PathVariable Integer id,
            @PathVariable String teamId) {
        return assignTeamToTicket(id, teamId);
    }

    private ResponseEntity<Ticket> assignTeamToTicket(Integer id, String teamId) {
        Optional<Ticket> opt = ticketRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Ticket ticket = opt.get();
        ticket.setTeamId(teamId);
        return ResponseEntity.ok(ticketRepository.save(ticket));
    }

    @PostMapping("/{id}/assign-user")
    public ResponseEntity<Ticket> assignUser(
            @PathVariable Integer id,
            @RequestBody Map<String, String> body) {
        Optional<Ticket> opt = ticketRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        String uid = body != null ? body.get("assignedUserId") : null;
        String uname = body != null ? body.get("assignedUserName") : null;
        if (uid == null || uid.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        Ticket ticket = opt.get();
        ticket.setAssignedUserId(uid.trim());
        String name = uname != null ? uname.trim() : "";
        ticket.setAssignedUserName(name);
        // Champ historique utilise par le formulaire / liste tickets
        ticket.setAssignee(!name.isEmpty() ? name : uid.trim());
        Ticket saved = ticketRepository.save(ticket);
        ticketAssignNotificationService.notifyAssignee(id, saved, uid.trim());
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ticket> getTicketById(@PathVariable Integer id) {
        Optional<Ticket> ticket = ticketRepository.findById(id);
        return ticket.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Ticket> updateTicket(@PathVariable Integer id, @RequestBody Ticket ticketDetails) {
        Optional<Ticket> ticketOptional = ticketRepository.findById(id);
        if (ticketOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Ticket ticket = ticketOptional.get();
        ticket.setTitle(ticketDetails.getTitle());
        ticket.setDescription(ticketDetails.getDescription());
        ticket.setPriority(ticketDetails.getPriority());
        ticket.setStatus(ticketDetails.getStatus());
        ticket.setAssignee(ticketDetails.getAssignee());
        ticket.setTeamId(ticketDetails.getTeamId());
        ticket.setAssignedUserId(ticketDetails.getAssignedUserId());
        ticket.setAssignedUserName(ticketDetails.getAssignedUserName());

        if (ticketDetails.getCreatedAt() != null) {
            ticket.setCreatedAt(ticketDetails.getCreatedAt());
        }

        Ticket updatedTicket = ticketRepository.save(ticket);
        return ResponseEntity.ok(updatedTicket);
    }

    /** PATCH / PUT / POST — Feign et proxies utilisent souvent PUT ou POST (PATCH bloque parfois). */
    @RequestMapping(value = "/{id}/status", method = {RequestMethod.PATCH, RequestMethod.PUT, RequestMethod.POST})
    public ResponseEntity<Ticket> updateTicketStatus(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        Optional<Ticket> ticketOptional = ticketRepository.findById(id);
        if (ticketOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Ticket ticket = ticketOptional.get();
        ticket.setStatus(body.get("status"));
        return ResponseEntity.ok(ticketRepository.save(ticket));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable Integer id) {
        if (!ticketRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        ticketRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
