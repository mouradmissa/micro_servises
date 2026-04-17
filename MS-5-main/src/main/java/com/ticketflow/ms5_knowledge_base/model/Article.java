package com.ticketflow.ms5_knowledge_base.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.TextIndexed;

import java.util.*;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Document(collection = "articles")
public class Article {

    @Id
    private String id;

    @TextIndexed
    private String title;

    @TextIndexed
    private String content;

    @TextIndexed
    private List<String> tags;

    private List<Double> embedding;
    private Date createdAt;
    private Date updatedAt;
}