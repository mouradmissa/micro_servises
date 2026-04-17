package com.tonnom.tickets.tickets.client;

import com.tonnom.tickets.tickets.config.FeignConfig;
import com.tonnom.tickets.tickets.dto.UserSummary;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "USERS-TEAMS-SERVICE", configuration = FeignConfig.class)
public interface UsersClient {

    @GetMapping("/users/{id}")
    UserSummary getUserById(@PathVariable("id") Long id);
}
