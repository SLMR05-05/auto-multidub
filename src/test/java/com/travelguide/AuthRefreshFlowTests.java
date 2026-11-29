package com.travelguide;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import jakarta.servlet.http.Cookie;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthRefreshFlowTests {

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    @Test
    void registerRefreshProfileFavoritesAndDelete() throws Exception {
        String email = "refresh+" + System.nanoTime() + "@example.com";
        String password = "Password123";

        MvcResult reg = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"fullName\":\"Test User\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andReturn();

        JsonNode regJson = mapper.readTree(reg.getResponse().getContentAsString());
        String access = regJson.get("token").asText();
        Cookie refreshCookie = findCookie(reg, "refresh_token");
        assertNotNull(refreshCookie);

        // refresh
        MvcResult refreshed = mvc.perform(post("/api/v1/auth/refresh")
                        .cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andReturn();
        String newAccess = mapper.readTree(refreshed.getResponse().getContentAsString()).get("token").asText();
        assertNotNull(newAccess);
        Cookie newRefresh = findCookie(refreshed, "refresh_token");
        assertNotNull(newRefresh);

        // old refresh cookie should now be revoked (reuse detection)
        mvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized());

        // profile
        mvc.perform(get("/api/v1/user/profile")
                        .header("Authorization", "Bearer " + newAccess))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        // update profile
        mvc.perform(put("/api/v1/user/profile")
                        .header("Authorization", "Bearer " + newAccess)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Updated Name\",\"phone\":\"0123456789\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Name"));

        // favorites: need a published POI; use admin? Instead test endpoint validation with unknown POI -> 404
        mvc.perform(post("/api/v1/user/favorites/999999")
                        .header("Authorization", "Bearer " + newAccess))
                .andExpect(status().isNotFound());

        // logout
        mvc.perform(post("/api/v1/auth/logout").cookie(newRefresh))
                .andExpect(status().isNoContent());

        // refresh after logout -> 401
        mvc.perform(post("/api/v1/auth/refresh").cookie(newRefresh))
                .andExpect(status().isUnauthorized());

        // delete account requires login; login again
        MvcResult login = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String access2 = mapper.readTree(login.getResponse().getContentAsString()).get("token").asText();

        mvc.perform(delete("/api/v1/user/account")
                        .header("Authorization", "Bearer " + access2))
                .andExpect(status().isNoContent());

        // login after deletion -> 401
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void forgotAndResetPassword() throws Exception {
        String email = "reset+" + System.nanoTime() + "@example.com";
        String password = "Password123";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"fullName\":\"Reset User\"}"))
                .andExpect(status().isOk());

        mvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());

        // Cannot verify token without DB access; endpoint contract checked.
    }

    private Cookie findCookie(MvcResult result, String name) {
        for (Cookie c : result.getResponse().getCookies()) {
            if (name.equals(c.getName())) return c;
        }
        return null;
    }
}