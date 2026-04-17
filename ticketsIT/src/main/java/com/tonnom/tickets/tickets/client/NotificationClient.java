package com.tonnom.tickets.tickets.client;

import com.tonnom.tickets.tickets.config.FeignConfig;
import com.tonnom.tickets.tickets.dto.TicketAssignedNotificationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "TIKNOTIF-SERVICE", configuration = FeignConfig.class)
public interface NotificationClient {

    @PostMapping("/notify/ticket-assigned")
    void notifyTicketAssigned(@RequestBody TicketAssignedNotificationRequest body);
}
