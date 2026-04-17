package com.ticketflow.ms5_knowledge_base.repository;

import com.ticketflow.ms5_knowledge_base.model.Article;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;

public interface ArticleRepository extends MongoRepository<Article, String> {

    // ✅ Native MongoDB text search — much more efficient than loading all into memory
    @Query("{ $text: { $search: ?0 } }")
    List<Article> findByText(String text);
}