package com.tonnom.tickets.tickets;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@EnableDiscoveryClient
@SpringBootApplication
public class TicketsItApplication {

    public static void main(String[] args) {
        SpringApplication.run(TicketsItApplication.class, args);
    }

}
