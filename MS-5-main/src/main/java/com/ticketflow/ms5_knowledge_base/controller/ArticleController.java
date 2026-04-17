package com.ticketflow.ms5_knowledge_base.controller;

import com.ticketflow.ms5_knowledge_base.dto.ArticleDTO;
import com.ticketflow.ms5_knowledge_base.model.Article;
import com.ticketflow.ms5_knowledge_base.service.ArticleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/articles")
@RequiredArgsConstructor
public class ArticleController {

    private final ArticleService articleService;

    @GetMapping
    public List<Article> getAll() {
        return articleService.getAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Article> getById(@PathVariable String id) {
        return articleService.getById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Article> create(@RequestBody ArticleDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(articleService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Article> update(@PathVariable String id,
                                          @RequestBody ArticleDTO dto) {
        try {
            return ResponseEntity.ok(articleService.update(id, dto));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        try {
            articleService.delete(id);
            return ResponseEntity.noContent().build();
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Keyword search: GET /articles/search?q=reset+password
    @GetMapping("/search")
    public List<Article> search(@RequestParam String q) {
        return articleService.search(q);
    }

    // Semantic search: GET /articles/semantic?q=my+pc+is+slow&topK=3
    @GetMapping("/semantic")
    public List<Article> semanticSearch(@RequestParam String q,
                                        @RequestParam(defaultValue = "3") int topK) {
        return articleService.semanticSearch(q, topK);
    }
}