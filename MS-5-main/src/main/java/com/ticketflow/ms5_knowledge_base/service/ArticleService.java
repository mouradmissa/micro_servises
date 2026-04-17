package com.ticketflow.ms5_knowledge_base.service;

import com.ticketflow.ms5_knowledge_base.ai.EmbeddingService;
import com.ticketflow.ms5_knowledge_base.dto.ArticleDTO;
import com.ticketflow.ms5_knowledge_base.model.Article;
import com.ticketflow.ms5_knowledge_base.repository.ArticleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ArticleService {

    private final ArticleRepository repo;
    private final EmbeddingService embeddingService;

    public List<Article> getAll() {
        return repo.findAll();
    }

    public Optional<Article> getById(String id) {
        return repo.findById(id);
    }

    public Article create(ArticleDTO dto) {
        Article article = Article.builder()
                .title(dto.getTitle())
                .content(dto.getContent())
                .tags(dto.getTags())
                .createdAt(new Date())
                .updatedAt(new Date())
                .embedding(embeddingService.getEmbedding(dto.getContent()))
                .build();
        return repo.save(article);
    }

    // ✅ Update regenerates the embedding if content changed
    public Article update(String id, ArticleDTO dto) {
        Article existing = repo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Article not found: " + id));

        existing.setTitle(dto.getTitle());
        existing.setContent(dto.getContent());
        existing.setTags(dto.getTags());
        existing.setUpdatedAt(new Date());

        // Always regenerate — content may have changed
        existing.setEmbedding(embeddingService.getEmbedding(dto.getContent()));

        return repo.save(existing);
    }

    public void delete(String id) {
        if (!repo.existsById(id)) {
            throw new NoSuchElementException("Article not found: " + id);
        }
        repo.deleteById(id);
    }

    // 🔍 Simple keyword search — uses MongoDB $text index via repository
    public List<Article> search(String text) {
        return repo.findByText(text);
    }

    // 🤖 Semantic search — cosine similarity on embeddings
    public List<Article> semanticSearch(String text, int topK) {
        List<Double> inputVector = embeddingService.getQueryEmbedding(text); // ← use this
        return repo.findAll().stream()
                .filter(a -> a.getEmbedding() != null && !a.getEmbedding().isEmpty())
                .sorted((a, b) -> Double.compare(
                        embeddingService.similarity(inputVector, b.getEmbedding()),
                        embeddingService.similarity(inputVector, a.getEmbedding())))
                .limit(topK)
                .collect(Collectors.toList());
    }
}