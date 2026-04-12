package com.tonnom.user_teams.user_teams;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@EnableDiscoveryClient
@EnableFeignClients
@SpringBootApplication
public class UsersTeamsApplication {

    public static void main(String[] args) {
        SpringApplication.run(UsersTeamsApplication.class, args);
    }

}