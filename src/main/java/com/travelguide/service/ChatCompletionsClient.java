package com.travelguide.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.travelguide.service.AiProviderFileService.Provider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

/** Minimal OpenAI-compatible chat completions client (no SDK). */
@Service
public class ChatCompletionsClient {

    public record ChatMessage(String role, String content) {
    }

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public ChatCompletionsClient(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public String complete(Provider provider, List<ChatMessage> messages, int timeoutSeconds) {
        try {
            ObjectNode body = objectMapper.createObjectNode();
            body.put("model", provider.model());
            body.put("temperature", provider.temperature());
            body.put("max_tokens", provider.maxTokens());
            body.put("stream", false);
            ArrayNode messageArray = body.putArray("messages");
            for (ChatMessage message : messages) {
                messageArray.addObject()
                        .put("role", message.role())
                        .put("content", message.content());
            }

            HttpRequest request = HttpRequest.newBuilder(
                            URI.create(provider.baseUrl() + "/chat/completions"))
                    .timeout(Duration.ofSeconds(Math.max(timeoutSeconds, 1)))
                    .header("Authorization", "Bearer " + provider.apiKey())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            objectMapper.writeValueAsString(body), StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        providerError(response.statusCode(), response.body(), provider.apiKey()));
            }

            JsonNode content = objectMapper.readTree(response.body())
                    .path("choices").path(0).path("message").path("content");
            String text = content.asText("").trim();
            if (text.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "AI provider returned an empty answer");
            }
            return text;
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI provider request was interrupted");
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "AI provider request failed: " + ex.getClass().getSimpleName());
        }
    }

    private String providerError(int status, String body, String apiKey) {
        String detail = body == null ? "" : body.replace(apiKey, "***").replaceAll("\\s+", " ").trim();
        if (detail.length() > 300) {
            detail = detail.substring(0, 300);
        }
        return "AI provider error (HTTP " + status + ")" + (detail.isEmpty() ? "" : ": " + detail);
    }
}
