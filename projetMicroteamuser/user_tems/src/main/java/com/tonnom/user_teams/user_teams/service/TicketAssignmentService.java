package com.tonnom.user_teams.user_teams.service;

import com.tonnom.user_teams.user_teams.User;
import com.tonnom.user_teams.user_teams.client.TicketClient;
import com.tonnom.user_teams.user_teams.dto.TicketDTO;
import com.tonnom.user_teams.user_teams.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class TicketAssignmentService {

    private final TicketClient ticketClient;
    private final UserRepository userRepository;

    public TicketAssignmentService(TicketClient ticketClient, UserRepository userRepository) {
        this.ticketClient = ticketClient;
        this.userRepository = userRepository;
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
        return ticketClient.updateTicket(ticketId, ticket);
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
