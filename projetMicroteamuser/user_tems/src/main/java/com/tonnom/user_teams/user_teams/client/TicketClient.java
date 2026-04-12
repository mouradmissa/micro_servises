package com.tonnom.user_teams.user_teams.client;

import com.tonnom.user_teams.user_teams.dto.TicketDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@FeignClient(name = "TICKETSIT")
public interface TicketClient {

    @GetMapping("/tickets/{id}")
    TicketDTO getTicketById(@PathVariable("id") Integer id);

    @PutMapping("/tickets/{id}")
    TicketDTO updateTicket(@PathVariable("id") Integer id, @RequestBody TicketDTO ticket);

    @GetMapping("/tickets/by-team/{teamId}")
    List<TicketDTO> getTicketsByTeam(@PathVariable("teamId") String teamId);

    @GetMapping("/tickets/by-user/{userId}")
    List<TicketDTO> getTicketsByUser(@PathVariable("userId") String userId);

    /** PUT : plus fiable que PATCH avec certains clients Feign / proxies. */
    @PutMapping("/tickets/{id}/status")
    TicketDTO updateTicketStatus(@PathVariable("id") Integer id, @RequestBody Map<String, String> body);
}
