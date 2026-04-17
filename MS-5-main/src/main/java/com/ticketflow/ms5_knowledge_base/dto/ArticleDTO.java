package com.ticketflow.ms5_knowledge_base.dto;

import lombok.Data;

import java.util.List;

// ✅ Only exposes fields the client is allowed to send.
// Embedding is always generated server-side — never trusted from input.
@Data
public class ArticleDTO {
    private String title;
    private String content;
    private List<String> tags;
}