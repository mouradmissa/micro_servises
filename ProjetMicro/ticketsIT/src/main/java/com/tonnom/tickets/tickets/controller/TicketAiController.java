package com.tonnom.tickets.tickets.controller;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tonnom.tickets.tickets.Ticket;
import com.tonnom.tickets.tickets.repository.TicketRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/tickets/ai")
public class TicketAiController {

    @Autowired
    private TicketRepository ticketRepository;

    /** Ne jamais committer de jeton : définir HF_API_TOKEN (env ou configuration). */
    @Value("${HF_API_TOKEN:}")
    private String hfApiToken;

    @Value("${GOOGLE_API_KEY:}")
    private String googleApiKey;

    private static final String HF_API_URL = "https://router.huggingface.co/hf-inference/models/facebook/bart-large-mnli";
    private static final String GEMINI_API_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=%s";
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostMapping("/priorize/{id}")
    public ResponseEntity<Map<String, Object>> priorizeTicketById(@PathVariable Integer id) {
        Optional<Ticket> ticketOptional = ticketRepository.findById(id);
        if (ticketOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Ticket not found", "ticketId", id));
        }
        if (hfApiToken == null || hfApiToken.isBlank()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "HF_API_TOKEN is not configured.", "ticketId", id));
        }

        Ticket ticket = ticketOptional.get();
        String inputText = (ticket.getTitle() == null ? "" : ticket.getTitle()) + " " + (ticket.getDescription() == null ? "" : ticket.getDescription());

        ProviderResult hfResult = callHuggingFace(inputText);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("ticketId", ticket.getId());
        result.put("priority", hfResult.getPriority());
        result.put("scores", hfResult.getScores());
        if (!hfResult.isOk()) {
            result.put("error", hfResult.getError());
        }

        return ResponseEntity.ok(result);
    }

    @PostMapping("/priorize-and-save/{id}")
    public ResponseEntity<Map<String, Object>> priorizeAndSaveTicketById(@PathVariable Integer id) {
        Optional<Ticket> ticketOptional = ticketRepository.findById(id);
        if (ticketOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Ticket not found", "ticketId", id));
        }
        if (hfApiToken == null || hfApiToken.isBlank()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "HF_API_TOKEN is not configured.", "ticketId", id));
        }

        Ticket ticket = ticketOptional.get();
        String oldPriority = ticket.getPriority();
        String inputText = (ticket.getTitle() == null ? "" : ticket.getTitle()) + " " + (ticket.getDescription() == null ? "" : ticket.getDescription());

        ProviderResult hfResult = callHuggingFace(inputText);
        String newPriority = hfResult.getPriority();

        ticket.setPriority(newPriority);
        ticketRepository.save(ticket);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("ticketId", ticket.getId());
        result.put("oldPriority", oldPriority);
        result.put("newPriority", newPriority);
        result.put("scores", hfResult.getScores());
        result.put("updated", true);
        if (!hfResult.isOk()) {
            result.put("error", hfResult.getError());
        }

        return ResponseEntity.ok(result);
    }

    @PostMapping("/consensus-and-save/{id}")
    public ResponseEntity<?> consensusAndSave(@PathVariable Integer id) {
        Optional<Ticket> ticketOptional = ticketRepository.findById(id);
        if (ticketOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Ticket not found", "ticketId", id));
        }

        if (hfApiToken == null || hfApiToken.isBlank()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "HF_API_TOKEN is not configured on the server.", "ticketId", id));
        }

        Ticket ticket = ticketOptional.get();
        String oldPriority = ticket.getPriority();
        String inputText = (ticket.getTitle() == null ? "" : ticket.getTitle()) + " "
                + (ticket.getDescription() == null ? "" : ticket.getDescription());

        ProviderResult hfResult = callHuggingFace(inputText);
        ProviderResult geminiResult = callGemini(inputText);

        String finalPriority = determineConsensus(hfResult, geminiResult);

        ticket.setPriority(finalPriority);
        ticketRepository.save(ticket);

        ConsensusResponse response = new ConsensusResponse(
                ticket.getId(),
                oldPriority,
                finalPriority,
                hfResult,
                geminiResult,
                "HF_FIRST_IF_CONFIDENT",
                true,
                Instant.now().toString()
        );

        return ResponseEntity.ok(response);
    }

    private ProviderResult callHuggingFace(String inputText) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(hfApiToken);
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set(HttpHeaders.ACCEPT, "application/json");

        Map<String, Object> payload = new HashMap<>();
        payload.put("inputs", inputText);
        payload.put("parameters", Map.of("candidate_labels", Arrays.asList("HAUTE", "MOYENNE", "BASSE")));

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);

        try {
            if (!inputText.isEmpty()) {
                System.out.println("Calling Hugging Face for: \"" + inputText.substring(0, Math.min(50, inputText.length())) + "...\"");
            }
            ResponseEntity<String> response = restTemplate.postForEntity(HF_API_URL, entity, String.class);
            String responseBody = response.getBody();
            System.out.println("HF raw response: " + responseBody);

            if (responseBody == null || responseBody.isBlank()) {
                return ProviderResult.error("huggingFace", "Empty response from API");
            }

            JsonNode root = objectMapper.readTree(responseBody);
            String priority = "BASSE";
            List<Double> scores = new ArrayList<>();

            if (root.isArray() && !root.isEmpty()) {
                priority = root.get(0).path("label").asText("BASSE");
                for (JsonNode item : root) scores.add(item.path("score").asDouble(0.0));
            } else if (root.isObject()) {
                JsonNode labelsNode = root.path("labels");
                JsonNode scoresNode = root.path("scores");
                if (!labelsNode.isEmpty()) priority = labelsNode.get(0).asText("BASSE");
                if (!scoresNode.isEmpty()) for (JsonNode s : scoresNode) scores.add(s.asDouble(0.0));
            }

            return new ProviderResult(true, priority, scores.isEmpty() ? 0.0 : scores.get(0), scores, null, null);

        } catch (HttpClientErrorException e) {
            System.err.println("Hugging Face API error: " + e.getResponseBodyAsString());
            return ProviderResult.error("huggingFace", "API Error: " + e.getStatusCode());
        } catch (Exception e) {
            System.err.println("Failed to process Hugging Face response: " + e.getMessage());
            return ProviderResult.error("huggingFace", "Internal processing error: " + e.getClass().getSimpleName());
        }
    }

    private ProviderResult callGemini(String inputText) {
        if (googleApiKey == null || googleApiKey.isBlank()) {
            System.out.println("GOOGLE_API_KEY is not set. Skipping Gemini call.");
            return ProviderResult.error("gemini", "API key not configured");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        String prompt = String.format(
                "Classifie ce ticket dans une seule priorité parmi HAUTE, MOYENNE, BASSE. Réponds STRICTEMENT en JSON valide sans texte supplémentaire: {\"priority\":\"HAUTE|MOYENNE|BASSE\",\"score\":0.0-1.0}. Ticket: %s",
                inputText
        );
        Map<String, Object> payload = Map.of("contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))));
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);
        String formattedUrl = String.format(GEMINI_API_URL, googleApiKey);

        try {
            if (!inputText.isEmpty()) {
                System.out.println("Calling Gemini for: \"" + inputText.substring(0, Math.min(50, inputText.length())) + "...\"");
            }
            ResponseEntity<String> response = restTemplate.postForEntity(formattedUrl, entity, String.class);
            String responseBody = response.getBody();

            if (responseBody == null) {
                return ProviderResult.error("gemini", "Empty response from API");
            }

            JsonNode root = objectMapper.readTree(responseBody);
            String rawText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText();
            System.out.println("Gemini raw text response: " + rawText);

            if (rawText.isBlank()) {
                return ProviderResult.error("gemini", "No text content in response");
            }

            try {
                JsonNode innerJson = objectMapper.readTree(rawText);
                String priority = innerJson.path("priority").asText("MOYENNE").toUpperCase(Locale.ROOT);
                if (!Set.of("HAUTE","MOYENNE","BASSE").contains(priority)) {
                    priority = "MOYENNE";
                }
                double score = Math.max(0.0, Math.min(1.0, innerJson.path("score").asDouble(0.0)));
                return new ProviderResult(true, priority, score, null, rawText, null);
            } catch (JsonProcessingException e) {
                System.err.println("Failed to parse JSON from Gemini response: " + rawText);
                return new ProviderResult(false, "MOYENNE", 0.0, null, rawText, "Failed to parse JSON content");
            }

        } catch (HttpClientErrorException e) {
            System.err.println("Gemini API error: " + e.getResponseBodyAsString());
            return ProviderResult.error("gemini", "API Error: " + e.getStatusCode());
        } catch (Exception e) {
            System.err.println("Failed to process Gemini response: " + e.getMessage());
            return ProviderResult.error("gemini", "Internal processing error: " + e.getClass().getSimpleName());
        }
    }

    private String determineConsensus(ProviderResult hf, ProviderResult gemini) {
        String result;

        // 1) si un seul provider est dispo, on prend celui dispo
        if (hf.isOk() && !gemini.isOk()) {
            result = hf.getPriority();
        } else if (!hf.isOk() && gemini.isOk()) {
            result = gemini.getPriority();
        }
        // 2) règle normale si les deux sont OK
        else if (hf.isOk() && hf.getScore() >= 0.60) {
            result = hf.getPriority();
        } else if (gemini.isOk() && gemini.getScore() >= 0.60) {
            result = gemini.getPriority();
        } else if (hf.isOk() && gemini.isOk() && hf.getPriority().equals(gemini.getPriority())) {
            result = hf.getPriority();
        } else {
            result = "MOYENNE";
        }

        if (!Set.of("HAUTE", "MOYENNE", "BASSE").contains(result)) {
            result = "MOYENNE";
        }
        return result;
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private static class ProviderResult {
        private boolean ok;
        private String priority;
        private double score;
        private List<Double> scores;
        private String raw;
        private String error;

        public ProviderResult(boolean ok, String priority, double score, List<Double> scores, String raw, String error) {
            this.ok = ok;
            this.priority = priority;
            this.score = score;
            this.scores = scores;
            this.raw = raw;
            this.error = error;
        }

        public static ProviderResult error(String provider, String message) {
            System.err.printf("Error with provider %s: %s%n", provider, message);
            return new ProviderResult(false, "BASSE", 0.0, null, null, message);
        }

        public boolean isOk() { return ok; }
        public String getPriority() { return priority; }
        public double getScore() { return score; }
        public List<Double> getScores() { return scores; }
        public String getRaw() { return raw; }
        public String getError() { return error; }
    }

    private static class ConsensusResponse {
        private int ticketId;
        private String oldPriority;
        private String finalPriority;
        private Map<String, ProviderResult> providers;
        private String strategy;
        private boolean updated;
        private String timestamp;

        public ConsensusResponse(int ticketId, String oldPriority, String finalPriority, ProviderResult hf, ProviderResult gemini, String strategy, boolean updated, String timestamp) {
            this.ticketId = ticketId;
            this.oldPriority = oldPriority;
            this.finalPriority = finalPriority;
            this.providers = Map.of("huggingFace", hf, "gemini", gemini);
            this.strategy = strategy;
            this.updated = updated;
            this.timestamp = timestamp;
        }

        public int getTicketId() { return ticketId; }
        public String getOldPriority() { return oldPriority; }
        public String getFinalPriority() { return finalPriority; }
        public Map<String, ProviderResult> getProviders() { return providers; }
        public String getStrategy() { return strategy; }
        public boolean isUpdated() { return updated; }
        public String getTimestamp() { return timestamp; }
    }
}
