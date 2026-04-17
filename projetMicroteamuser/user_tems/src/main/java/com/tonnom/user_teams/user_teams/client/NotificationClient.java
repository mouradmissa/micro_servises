package com.tonnom.user_teams.user_teams.client;

import com.tonnom.user_teams.user_teams.config.FeignConfig;
import com.tonnom.user_teams.user_teams.dto.TicketAssignedNotificationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * Appels au microservice Node tiknotif via Eureka ({@code TIKNOTIF-SERVICE}).
 */
@FeignClient(name = "TIKNOTIF-SERVICE", configuration = FeignConfig.class)
public interface NotificationClient {

    @PostMapping("/notify/ticket-assigned")
    void notifyTicketAssigned(@RequestBody TicketAssignedNotificationRequest body);
}
