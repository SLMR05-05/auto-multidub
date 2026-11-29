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

        mvc.perform(post("/api/v1/app/assistant/sessions/" + id + "/messages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Xin chào\",\"languageCode\":\"vi\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").exists());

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

    private String loginAdmin() throws Exception {
        MvcResult r = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@test.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }
}