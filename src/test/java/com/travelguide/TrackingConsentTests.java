package com.travelguide;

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
class TrackingConsentTests {

    @Autowired private MockMvc mvc;

    private void register(String deviceId, boolean consent) throws Exception {
        mvc.perform(post("/api/v1/app/devices/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceId\":\"" + deviceId + "\",\"analyticsConsent\":" + consent + "}"))
                .andExpect(status().isOk());
    }

    @Test
    void trackingRequiresConsentAndAcceptsPoints() throws Exception {
        register("track-dev-1", false);
        mvc.perform(post("/api/v1/app/tracking/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"session-1\",\"deviceId\":\"track-dev-1\"}"))
                .andExpect(status().isForbidden());

        register("track-dev-2", true);
        mvc.perform(post("/api/v1/app/tracking/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"session-2\",\"deviceId\":\"track-dev-2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("session-2"));

        mvc.perform(post("/api/v1/app/tracking/sessions/session-2/points")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"points\":[{\"latitude\":10.76,\"longitude\":106.7,\"accuracy\":8.5,\"recordedAt\":\"2026-01-01T10:00:00\"}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acceptedPoints").value(1));

        mvc.perform(post("/api/v1/app/tracking/sessions/session-2/end")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"endedAt\":\"2026-01-01T10:05:00\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.endedAt").exists());
    }
}
