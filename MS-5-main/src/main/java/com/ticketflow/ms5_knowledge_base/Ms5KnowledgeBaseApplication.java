package com.ticketflow.ms5_knowledge_base;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;


@SpringBootApplication
@EnableDiscoveryClient
public class Ms5KnowledgeBaseApplication {

	public static void main(String[] args) {
		SpringApplication.run(Ms5KnowledgeBaseApplication.class, args);
	}

}
