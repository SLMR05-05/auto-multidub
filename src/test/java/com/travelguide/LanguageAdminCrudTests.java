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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LanguageAdminCrudTests {

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    private String adminToken() throws Exception {
        return mapper.readTree(mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@test.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString())
                .get("token").asText();
    }

    @Test
    void createToggleAndDeleteLanguage() throws Exception {
        String token = adminToken();
        // create
        MvcResult created = mvc.perform(post("/api/v1/languages/admin")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"fr\",\"name\":\"French\",\"nativeName\":\"Français\",\"localeTts\":\"fr-FR\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("fr"))
                .andReturn();
        long id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // disable
        mvc.perform(put("/api/v1/languages/admin/" + id + "/active?active=false")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // enable
        mvc.perform(put("/api/v1/languages/admin/" + id + "/active?active=true")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // delete
        mvc.perform(delete("/api/v1/languages/admin/" + id)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // vi cannot be deleted
    }
}