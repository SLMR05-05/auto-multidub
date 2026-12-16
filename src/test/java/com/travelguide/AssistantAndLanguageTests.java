package com.travelguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssistantAndLanguageTests {

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    @Test
    void assistantSessionFlow() throws Exception {
        MvcResult session = mvc.perform(post("/api/v1/app/assistant/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceId\":\"dev-test\",\"languageCode\":\"vi\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").exists())
                .andReturn();
        long id = mapper.readTree(session.getResponse().getContentAsString()).get("id").asLong();

        MvcResult reply = mvc.perform(post("/api/v1/app/assistant/sessions/" + id + "/messages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Xin chào\",\"languageCode\":\"vi\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").exists())
                .andReturn();
        assertFalse(reply.getResponse().getContentAsString().contains("LLM đa ngữ"));

        mvc.perform(get("/api/v1/app/assistant/sessions/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messages").isArray());

        mvc.perform(delete("/api/v1/app/assistant/sessions/" + id))
                .andExpect(status().isOk());
    }

    @Test
    void adminLanguageCannotDisableVi() throws Exception {
        String token = loginAdmin();
        String body = mvc.perform(get("/api/v1/languages/admin")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        // find vi id
        com.fasterxml.jackson.databind.JsonNode arr = mapper.readTree(body);
        Long viId = null;
        for (com.fasterxml.jackson.databind.JsonNode n : arr) {
            if ("vi".equals(n.get("code").asText())) viId = n.get("id").asLong();
        }
        assertNotNull(viId);
        mvc.perform(put("/api/v1/languages/admin/" + viId + "/active?active=false")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void transcribeWithoutProviderReturns501() throws Exception {
        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "a.wav", "audio/wav", new byte[]{1, 2, 3});
        mvc.perform(multipart("/api/v1/app/assistant/transcribe").file(file))
                .andExpect(status().isNotImplemented());
    }

    @Test
    void assistantUsesActiveProviderEndToEnd() throws Exception {
        java.nio.file.Files.deleteIfExists(java.nio.file.Path.of("target/test-ai-providers.json"));
        com.sun.net.httpserver.HttpServer server =
                com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            byte[] body = "{\"choices\":[{\"message\":{\"content\":\"Xin chào từ AI\"}}]}"
                    .getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            String token = loginAdmin();
            MvcResult created = mvc.perform(post("/api/v1/admin/ai-providers")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"Local fake","baseUrl":"http://127.0.0.1:%d/v1",
                                     "apiKey":"test-key-1234","model":"test-model",
                                     "temperature":0.6,"maxTokens":700,"enabled":true}
                                    """.formatted(server.getAddress().getPort())))
                    .andExpect(status().isOk())
                    .andReturn();
            String providerId = mapper.readTree(created.getResponse().getContentAsString())
                    .get("id").asText();
            mvc.perform(post("/api/v1/admin/ai-providers/" + providerId + "/activate")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());

            MvcResult session = mvc.perform(post("/api/v1/app/assistant/sessions")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"deviceId\":\"dev-ai\",\"languageCode\":\"vi\"}"))
                    .andExpect(status().isOk())
                    .andReturn();
            long sessionId = mapper.readTree(session.getResponse().getContentAsString())
                    .get("id").asLong();

            mvc.perform(post("/api/v1/app/assistant/sessions/" + sessionId + "/messages")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"text\":\"Xin chào\",\"languageCode\":\"vi\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").value("Xin chào từ AI"));
        } finally {
            server.stop(0);
            java.nio.file.Files.deleteIfExists(java.nio.file.Path.of("target/test-ai-providers.json"));
        }
    }

    @Test
    void adminAiProviderCrudMasksKeyAndVisitorIsForbidden() throws Exception {
        java.nio.file.Files.deleteIfExists(java.nio.file.Path.of("target/test-ai-providers.json"));
        String token = loginAdmin();

        MvcResult created = mvc.perform(post("/api/v1/admin/ai-providers")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Test AI","baseUrl":"https://api.openai.com/v1",
                                 "apiKey":"sk-test-secret-1234","model":"gpt-4o-mini",
                                 "temperature":0.6,"maxTokens":700,"enabled":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apiKey").doesNotExist())
                .andReturn();
        String id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/v1/admin/ai-providers")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.providers[0].apiKeyMasked").value("••••1234"))
                .andExpect(jsonPath("$.providers[0].apiKey").doesNotExist());

        mvc.perform(put("/api/v1/admin/ai-providers/" + id)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Test AI","baseUrl":"https://api.openai.com/v1",
                                 "model":"gpt-4o-mini","temperature":0.6,
                                 "maxTokens":700,"enabled":false}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        mvc.perform(delete("/api/v1/admin/ai-providers/" + id)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());

        MvcResult registered = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ai-provider-visitor@test.local","password":"Visitor123!",
                                 "fullName":"AI Provider Visitor"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String visitorToken = mapper.readTree(registered.getResponse().getContentAsString())
                .get("token").asText();

        mvc.perform(get("/api/v1/admin/ai-providers")
                        .header("Authorization", "Bearer " + visitorToken))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/ai-providers"))
                .andExpect(status().isForbidden());
    }

    private String loginAdmin() throws Exception {
        MvcResult r = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@test.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }
}