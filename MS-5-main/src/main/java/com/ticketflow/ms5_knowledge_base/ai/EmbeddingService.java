package com.ticketflow.ms5_knowledge_base.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EmbeddingService {

    private static final String SECRETS_FILENAME = "application-secrets.properties";

    private final RestTemplate restTemplate;
    private final Environment environment;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${huggingface.embedding.model:intfloat/multilingual-e5-small}")
    private String embeddingModel;

    /** Résout la clé : Spring (imports + env relaxé), puis variables d’environnement, puis fichier sur disque (remonte les dossiers depuis user.dir — utile si l’IDE a un mauvais cwd). */
    private String huggingFaceToken() {
        String k = environment.getProperty("huggingface.api.key");
        k = normalizeToken(k);
        if (!k.isEmpty()) {
            return k;
        }
        k = normalizeToken(firstNonBlankEnv("HUGGINGFACE_API_KEY", "HF_TOKEN"));
        if (!k.isEmpty()) {
            return k;
        }
        Path secrets = findSecretsPropertiesPath();
        if (secrets != null) {
            k = normalizeToken(readPropertyFromFile(secrets, "huggingface.api.key"));
        }
        return k;
    }

    private static String normalizeToken(String s) {
        if (s == null) {
            return "";
        }
        s = s.strip();
        if (s.startsWith("\uFEFF")) {
            s = s.substring(1).strip();
        }
        return s;
    }

    private static String firstNonBlankEnv(String a, String b) {
        String x = System.getenv(a);
        if (x != null && !x.isBlank()) {
            return x;
        }
        String y = System.getenv(b);
        if (y != null && !y.isBlank()) {
            return y;
        }
        return null;
    }

    /** Remonte jusqu’à 12 niveaux depuis user.dir pour trouver application-secrets.properties ; sinon ~/.ticketflow/ms5-secrets.properties */
    private static Path findSecretsPropertiesPath() {
        String userDir = System.getProperty("user.dir");
        if (userDir != null) {
            Path start = Path.of(userDir).toAbsolutePath().normalize();
            for (int i = 0; i < 12; i++) {
                Path candidate = start.resolve(SECRETS_FILENAME);
                if (Files.isRegularFile(candidate)) {
                    return candidate;
                }
                Path parent = start.getParent();
                if (parent == null || parent.equals(start)) {
                    break;
                }
                start = parent;
            }
        }
        Path home = Path.of(System.getProperty("user.home", "."))
                .resolve(".ticketflow")
                .resolve("ms5-secrets.properties");
        return Files.isRegularFile(home) ? home : null;
    }

    private static String readPropertyFromFile(Path path, String key) {
        Properties p = new Properties();
        try (var reader = Files.newBufferedReader(path)) {
            p.load(reader);
        } catch (IOException e) {
            return null;
        }
        return p.getProperty(key);
    }

    private String missingKeyHelp() {
        Path p = findSecretsPropertiesPath();
        if (p != null) {
            String v = readPropertyFromFile(p, "huggingface.api.key");
            if (v == null || normalizeToken(v).isEmpty()) {
                return "Le fichier « " + p.toAbsolutePath()
                        + " » est trouvé mais huggingface.api.key est vide : ajoutez votre jeton sur la même ligne, "
                        + "par ex. huggingface.api.key=hf_xxxxxxxx (fine-grained + Inference Providers). ";
            }
        }
        return "Créez « application-secrets.properties » à la racine du projet avec huggingface.api.key=hf_... "
                + "ou définissez la variable utilisateur Windows HUGGINGFACE_API_KEY. ";
    }

    private String featureExtractionUrl() {
        return "https://router.huggingface.co/hf-inference/models/"
                + embeddingModel
                + "/pipeline/feature-extraction";
    }

    private void requireToken() {
        if (huggingFaceToken().isEmpty()) {
            throw new IllegalStateException(
                    "huggingface.api.key est vide. " + missingKeyHelp()
                            + "Aide : https://huggingface.co/settings/tokens/new?ownUserPermissions=inference.serverless.write&tokenType=fineGrained"
            );
        }
    }

    private List<Double> postEmbedding(String prefixedInput) {
        requireToken();
        String token = huggingFaceToken();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));

        Map<String, Object> body = new HashMap<>();
        body.put("inputs", prefixedInput);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        String url = featureExtractionUrl();

        final String raw;
        try {
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);
            raw = response.getBody();
        } catch (HttpStatusCodeException e) {
            if (e.getStatusCode() == HttpStatus.UNAUTHORIZED) {
                throw new IllegalStateException(
                        "Hugging Face 401 Unauthorized : jeton manquant, révoqué, ou sans permission « Inference Providers » "
                                + "(serverless). Créez un jeton fine-grained avec inference.serverless.write : "
                                + "https://huggingface.co/settings/tokens/new?ownUserPermissions=inference.serverless.write&tokenType=fineGrained",
                        e
                );
            }
            throw new RuntimeException(
                    "Embedding API error " + e.getStatusCode() + ": " + e.getResponseBodyAsString(),
                    e
            );
        }

        if (raw == null || raw.isBlank()) {
            throw new RuntimeException("Embedding API returned empty response");
        }

        try {
            Object parsed = objectMapper.readValue(raw, Object.class);
            return extractEmbedding(parsed);
        } catch (Exception e) {
            throw new RuntimeException("Failed to parse embedding response: " + e.getMessage(), e);
        }
    }

    public List<Double> getEmbedding(String text) {
        // e5 models expect "query: " for search queries / "passage: " for documents
        return postEmbedding("passage: " + text);
    }

    // ✅ Handles ALL response shapes recursively:
    // [d1, d2, ...]              → flat (sentence embedding, already pooled)
    // [[d1, d2, ...], [...]]     → token-level, need mean pool
    // [[[d1,...], [...]], [...]] → batch of token-level, take first item then mean pool
    @SuppressWarnings("unchecked")
    private List<Double> extractEmbedding(Object obj) {
        if (!(obj instanceof List<?> list) || list.isEmpty()) {
            throw new RuntimeException("Unexpected embedding shape: " + obj);
        }

        Object first = list.get(0);

        if (first instanceof Number) {
            // Flat list of numbers → convert all to Double
            return ((List<Number>) list).stream()
                    .map(Number::doubleValue)
                    .collect(Collectors.toList());
        }

        if (first instanceof List<?> innerList) {
            if (innerList.isEmpty()) {
                throw new RuntimeException("Empty inner list in embedding response");
            }

            Object innerFirst = innerList.get(0);

            if (innerFirst instanceof Number) {
                // Shape: [[d1,d2,...], [d1,d2,...]] → token embeddings, mean pool
                List<List<Double>> tokenEmbeddings = ((List<List<Number>>) list).stream()
                        .map(tokens -> tokens.stream()
                                .map(Number::doubleValue)
                                .collect(Collectors.toList()))
                        .collect(Collectors.toList());
                return meanPool(tokenEmbeddings);
            }

            if (innerFirst instanceof List) {
                // Shape: [[[...]]] → batch wrapper, unwrap first element
                return extractEmbedding(innerList);
            }
        }

        throw new RuntimeException("Unrecognized embedding response shape");
    }

    private List<Double> meanPool(List<List<Double>> tokenEmbeddings) {
        int dims = tokenEmbeddings.get(0).size();
        double[] sum = new double[dims];
        for (List<Double> token : tokenEmbeddings) {
            for (int i = 0; i < dims; i++) {
                sum[i] += token.get(i);
            }
        }
        List<Double> result = new ArrayList<>(dims);
        for (double v : sum) {
            result.add(v / tokenEmbeddings.size());
        }
        return result;
    }

    public double similarity(List<Double> v1, List<Double> v2) {
        if (v1.size() != v2.size()) {
            throw new IllegalArgumentException(
                    "Embedding dimension mismatch: " + v1.size() + " vs " + v2.size()
            );
        }
        double dot = 0, norm1 = 0, norm2 = 0;
        for (int i = 0; i < v1.size(); i++) {
            dot   += v1.get(i) * v2.get(i);
            norm1 += v1.get(i) * v1.get(i);
            norm2 += v2.get(i) * v2.get(i);
        }
        return dot / (Math.sqrt(norm1) * Math.sqrt(norm2) + 1e-9);
    }


    public List<Double> getQueryEmbedding(String query) {
        return postEmbedding("query: " + query);
    }
}