package com.tonnom.tickets.tickets.service;

import com.tonnom.tickets.tickets.Ticket;
import com.tonnom.tickets.tickets.client.NotificationClient;
import com.tonnom.tickets.tickets.client.UsersClient;
import com.tonnom.tickets.tickets.dto.TicketAssignedNotificationRequest;
import com.tonnom.tickets.tickets.dto.UserSummary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class TicketAssignNotificationService {

    private static final Logger log = LoggerFactory.getLogger(TicketAssignNotificationService.class);

    private final UsersClient usersClient;
    private final NotificationClient notificationClient;

    public TicketAssignNotificationService(UsersClient usersClient, NotificationClient notificationClient) {
        this.usersClient = usersClient;
        this.notificationClient = notificationClient;
    }

    /**
     * Envoie l'email via tiknotif ; l'adresse vient du user en base (USERS-TEAMS-SERVICE).
     */
    public void notifyAssignee(Integer ticketId, Ticket ticket, String assignedUserIdStr) {
        if (assignedUserIdStr == null || assignedUserIdStr.isBlank()) {
            return;
        }
        long userId;
        try {
            userId = Long.parseLong(assignedUserIdStr.trim());
        } catch (NumberFormatException e) {
            log.debug("assignedUserId non numerique, pas de mail: {}", assignedUserIdStr);
            return;
        }
        try {
            UserSummary user = usersClient.getUserById(userId);
            if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
                log.warn("Pas d'email pour user id={}, notification ignoree", userId);
                return;
            }
            String titre = ticket.getTitle() != null && !ticket.getTitle().isBlank()
                    ? ticket.getTitle()
                    : "(sans titre)";
            String description = ticket.getDescription() != null && !ticket.getDescription().isBlank()
                    ? ticket.getDescription()
                    : "-";
            notificationClient.notifyTicketAssigned(new TicketAssignedNotificationRequest(
                    user.getEmail().trim(),
                    ticketId,
                    titre,
                    description));
        } catch (Exception e) {
            log.warn("Echec notification assignation ticket {}: {}", ticketId, e.getMessage());
        }
    }
}
