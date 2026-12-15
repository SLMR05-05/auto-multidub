package com.travelguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelguide.entity.AudioMode;
import com.travelguide.entity.PlaybackLog;
import com.travelguide.entity.Poi;
import com.travelguide.entity.Tour;
import com.travelguide.entity.TourPoi;
import com.travelguide.entity.TriggerType;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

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
    @Transactional
    void filtersByTourMembership(@Autowired EntityManager em) throws Exception {
        Poi poi = new Poi();
        poi.setCode("heatmap-stop");
        poi.setName("Heatmap stop");
        em.persist(poi);
        Tour tour = new Tour();
        tour.setCode("heatmap-tour");
        tour.setName("Heatmap tour");
        em.persist(tour);
        TourPoi stop = new TourPoi();
        stop.setTour(tour);
        stop.setPoi(poi);
        stop.setOrderIndex(1);
        em.persist(stop);

        for (int i = 0; i < 6; i++) {
            String device = "heat-tour-" + i;
            seedDevice(device);
            if (i == 5) continue; // The sixth device never listened to this tour.
            PlaybackLog log = new PlaybackLog();
            log.setId("listen-" + device);
            log.setDeviceId(device);
            log.setPoiId(poi.getId());
            log.setLanguageCode("vi");
            log.setTriggerType(TriggerType.GPS);
            log.setAudioMode(AudioMode.PRERECORDED);
            log.setStartTime(LocalDateTime.parse(DATE + "T10:01:00"));
            log.setListenedSeconds(12);
            log.setValidListen(true);
            em.persist(log);
        }
        em.flush();
        String token = adminToken();
        String url = "/api/v1/admin/analytics/heatmap?from=" + DATE + "&to=" + DATE + "&tourId=";
        mvc.perform(get(url + tour.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells[0].deviceCount").value(5));
        mvc.perform(get(url + 999999).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells.length()").value(0));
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
