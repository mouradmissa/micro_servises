package com.tonnom.user_teams.user_teams.service;

import com.tonnom.user_teams.user_teams.User;
import com.tonnom.user_teams.user_teams.client.NotificationClient;
import com.tonnom.user_teams.user_teams.client.TicketClient;
import com.tonnom.user_teams.user_teams.dto.TicketAssignedNotificationRequest;
import com.tonnom.user_teams.user_teams.dto.TicketDTO;
import com.tonnom.user_teams.user_teams.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class TicketAssignmentService {

    private static final Logger log = LoggerFactory.getLogger(TicketAssignmentService.class);

    private final TicketClient ticketClient;
    private final UserRepository userRepository;
    private final NotificationClient notificationClient;

    public TicketAssignmentService(
            TicketClient ticketClient,
            UserRepository userRepository,
            NotificationClient notificationClient) {
        this.ticketClient = ticketClient;
        this.userRepository = userRepository;
        this.notificationClient = notificationClient;
    }

    public TicketDTO assignTeamToTicket(Integer ticketId, String teamId) {
        TicketDTO ticket = ticketClient.getTicketById(ticketId);
        ticket.setTeamId(teamId);
        return ticketClient.updateTicket(ticketId, ticket);
    }

    public TicketDTO assignUserToTicket(Integer ticketId, Long userId) {
        TicketDTO ticket = ticketClient.getTicketById(ticketId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));
        ticket.setAssignedUserId(String.valueOf(userId));
        String displayName = user.getName() != null ? user.getName().trim() : "";
        ticket.setAssignedUserName(displayName);
        ticket.setAssignee(!displayName.isEmpty() ? displayName : String.valueOf(userId));
        TicketDTO updated = ticketClient.updateTicket(ticketId, ticket);
        sendAssignmentEmail(user, ticketId, ticket);
        return updated;
    }

    private void sendAssignmentEmail(User user, Integer ticketId, TicketDTO ticketForContent) {
        String email = user.getEmail();
        if (email == null || email.isBlank()) {
            log.warn("Pas d'email pour l'utilisateur id={}, notification tiknotif ignoree", user.getId());
            return;
        }
        String titre = ticketForContent.getTitle() != null && !ticketForContent.getTitle().isBlank()
                ? ticketForContent.getTitle()
                : "(sans titre)";
        String description = ticketForContent.getDescription() != null && !ticketForContent.getDescription().isBlank()
                ? ticketForContent.getDescription()
                : "-";
        try {
            notificationClient.notifyTicketAssigned(new TicketAssignedNotificationRequest(
                    email.trim(),
                    ticketId,
                    titre,
                    description));
        } catch (Exception e) {
            log.warn("Echec notification email (tiknotif) pour ticket {}: {}", ticketId, e.getMessage());
        }
    }

    public List<TicketDTO> getTicketsByTeam(String teamId) {
        return ticketClient.getTicketsByTeam(teamId);
    }

    public List<TicketDTO> getTicketsByUser(String userId) {
        return ticketClient.getTicketsByUser(userId);
    }

    public TicketDTO updateTicketStatus(Integer ticketId, String status) {
        return ticketClient.updateTicketStatus(ticketId, Map.of("status", status));
    }
}
