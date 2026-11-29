package com.travelguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HeatmapFilterTests {

    private static final String DATE = "2026-01-05"; // Monday

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    private String adminToken() throws Exception {
        return mapper.readTree(mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@test.local\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString())
                .get("token").asText();
    }

    private void seedDevice(String deviceId) throws Exception {
        mvc.perform(post("/api/v1/app/devices/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceId\":\"" + deviceId + "\",\"analyticsConsent\":true}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/app/tracking/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"hs-" + deviceId + "\",\"deviceId\":\"" + deviceId + "\"}"))
                .andExpect(status().isOk());
        for (int i = 0; i < 3; i++) {
            String latitude = String.valueOf(10.760 + i * 0.002);
            mvc.perform(post("/api/v1/app/tracking/sessions/hs-" + deviceId + "/points")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"points\":[{\"latitude\":" + latitude
                                    + ",\"longitude\":106.700,\"accuracy\":5.0,\"recordedAt\":\""
                                    + DATE + "T10:0" + i + ":00\"}]}"))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void filtersHeatmapByHourWeekdayAndValidatesInput() throws Exception {
        for (int i = 0; i < 5; i++) seedDevice("hm-dev-" + i);
        String token = adminToken();

        mvc.perform(get("/api/v1/admin/analytics/heatmap?from=" + DATE + "&to=" + DATE)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells[0].deviceCount").value(5));

        mvc.perform(get("/api/v1/admin/analytics/heatmap?from=" + DATE + "&to=" + DATE
                        + "&dayOfWeek=2").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells.length()").value(0));

        mvc.perform(get("/api/v1/admin/analytics/heatmap?from=" + DATE + "&to=" + DATE
                        + "&hourFrom=11&hourTo=12").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells.length()").value(0));

        mvc.perform(get("/api/v1/admin/analytics/heatmap?from=" + DATE + "&to=" + DATE
                        + "&dayOfWeek=1&hourFrom=10&hourTo=10").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells[0].deviceCount").value(5));

        mvc.perform(get("/api/v1/admin/analytics/heatmap?from=" + DATE + "&to=" + DATE
                        + "&dayOfWeek=9").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }
}
