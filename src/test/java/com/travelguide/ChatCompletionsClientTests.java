package com.travelguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import com.travelguide.service.AiProviderFileService.Provider;
import com.travelguide.service.ChatCompletionsClient;
import com.travelguide.service.ChatCompletionsClient.ChatMessage;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class ChatCompletionsClientTests {

    private Provider provider(int port, String apiKey) {
        return new Provider("id", "test", "http://127.0.0.1:" + port + "/v1", apiKey,
                "test-model", 0.6, 700, true, "now");
    }

    @Test
    void sendsBearerTokenAndReadsContent() throws Exception {
        AtomicReference<String> authorization = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            byte[] body = "{\"choices\":[{\"message\":{\"content\":\"Xin chào\"}}]}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            ChatCompletionsClient client = new ChatCompletionsClient(new ObjectMapper());
            String answer = client.complete(provider(server.getAddress().getPort(), "test-key"),
                    List.of(new ChatMessage("user", "hi")), 5);

            assertEquals("Xin chào", answer);
            assertEquals("Bearer test-key", authorization.get());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void providerErrorDoesNotLeakApiKey() throws Exception {
        String apiKey = "secret-key-123";
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            byte[] body = ("invalid " + apiKey).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(401, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            ChatCompletionsClient client = new ChatCompletionsClient(new ObjectMapper());
            ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                    () -> client.complete(provider(server.getAddress().getPort(), apiKey),
                            List.of(new ChatMessage("user", "hi")), 5));

            assertFalse(ex.getReason().contains(apiKey));
            assertTrue(ex.getReason().contains("401"));
        } finally {
            server.stop(0);
        }
    }
}
