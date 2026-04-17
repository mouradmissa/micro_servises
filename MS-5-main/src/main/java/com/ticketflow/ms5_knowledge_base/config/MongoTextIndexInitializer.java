package com.ticketflow.ms5_knowledge_base.config;

import com.ticketflow.ms5_knowledge_base.model.Article;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.TextIndexDefinition;
import org.springframework.stereotype.Component;

/**
 * MongoDB exige un index texte sur la collection pour {@code $text} ({@code findByText}).
 * Sans cet index : erreur 27 IndexNotFound.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MongoTextIndexInitializer {

    private final MongoTemplate mongoTemplate;

    @PostConstruct
    void ensureTextIndex() {
        TextIndexDefinition textIndex = TextIndexDefinition.builder()
                .onField("title")
                .onField("content")
                .onField("tags")
                .build();
        mongoTemplate.indexOps(Article.class).ensureIndex(textIndex);
        log.info("Index texte MongoDB vérifié/créé sur la collection articles (title, content, tags).");
    }
}
