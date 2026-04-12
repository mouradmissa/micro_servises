package com.tonnom.user_teams.user_teams.controller;

import com.tonnom.user_teams.user_teams.dto.TicketDTO;
import com.tonnom.user_teams.user_teams.service.TicketAssignmentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Routes sous {@code /teams/ops} pour eviter tout conflit avec {@code TeamController}
 * ({@code GET /teams/{id}}) et les 404 ambigus (ex. chemins multi-segments).
 */
@RestController
@RequestMapping("/teams/ops")
public class TicketAssignmentController {

    private final TicketAssignmentService ticketAssignmentService;

    public TicketAssignmentController(TicketAssignmentService ticketAssignmentService) {
        this.ticketAssignmentService = ticketAssignmentService;
    }

    @PostMapping("/assign-team/{ticketId}/{teamId}")
    public ResponseEntity<TicketDTO> assignTeam(
            @PathVariable Integer ticketId,
            @PathVariable String teamId) {
        return ResponseEntity.ok(ticketAssignmentService.assignTeamToTicket(ticketId, teamId));
    }

    @PostMapping("/assign-user/{ticketId}/{userId}")
    public ResponseEntity<TicketDTO> assignUser(
            @PathVariable Integer ticketId,
            @PathVariable Long userId) {
        return ResponseEntity.ok(ticketAssignmentService.assignUserToTicket(ticketId, userId));
    }

    @GetMapping("/team/{teamId}/tickets")
    public ResponseEntity<List<TicketDTO>> getTeamTickets(@PathVariable String teamId) {
        return ResponseEntity.ok(ticketAssignmentService.getTicketsByTeam(teamId));
    }

    @GetMapping("/user/{userId}/tickets")
    public ResponseEntity<List<TicketDTO>> getUserTickets(@PathVariable String userId) {
        return ResponseEntity.ok(ticketAssignmentService.getTicketsByUser(userId));
    }

    /** PATCH, POST ou PUT — evite 403/404 si un proxy ou le navigateur bloque PATCH. */
    @RequestMapping(value = "/ticket-status/{ticketId}", method = {RequestMethod.PATCH, RequestMethod.POST, RequestMethod.PUT})
    public ResponseEntity<TicketDTO> updateStatus(
            @PathVariable Integer ticketId,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ticketAssignmentService.updateTicketStatus(ticketId, body.get("status")));
    }
}
