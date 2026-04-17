package com.tonnom.tickets.sereureka;


import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

@SpringBootApplication
@EnableEurekaServer
public class SerEurekaApplication {
    public static void main(String[] args) {
        SpringApplication.run(SerEurekaApplication.class, args);
    }
}