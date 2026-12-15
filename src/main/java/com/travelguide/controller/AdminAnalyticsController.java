package com.travelguide.controller;

import com.travelguide.dto.AnalyticsDtos.*;
import com.travelguide.entity.TriggerType;
import com.travelguide.service.AnalyticsService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/analytics")
@PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
public class AdminAnalyticsController {

    private final AnalyticsService analytics;

    public AdminAnalyticsController(AnalyticsService analytics) {
        this.analytics = analytics;
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(@RequestParam(required = false) LocalDate from,
                                       @RequestParam(required = false) LocalDate to) {
        return analytics.dashboard(from, to);
    }

    @GetMapping("/top-pois")
    public TopPoisResponse topPois(@RequestParam(required = false) LocalDate from,
                                   @RequestParam(required = false) LocalDate to,
                                   @RequestParam(defaultValue = "10") int limit,
                                   @RequestParam(required = false) String languageCode,
                                   @RequestParam(required = false) TriggerType triggerType,
                                   @RequestParam(required = false) Long tourId) {
        return analytics.topPois(from, to, limit, languageCode, triggerType, tourId);
    }

    @GetMapping("/listen-heatmap")
    public java.util.List<ListenSpot> listenHeatmap(@RequestParam LocalDate from, @RequestParam LocalDate to,
                                                    @RequestParam(required = false) Integer hourFrom,
                                                    @RequestParam(required = false) Integer hourTo,
                                                    @RequestParam(required = false) Integer dayOfWeek,
                                                    @RequestParam(required = false) Long tourId) {
        return analytics.listenHeatmap(from, to, hourFrom, hourTo, dayOfWeek, tourId);
    }

    @GetMapping("/heatmap")
    public HeatmapResponse heatmap(@RequestParam(required = false) LocalDate from,
                                   @RequestParam(required = false) LocalDate to,
                                   @RequestParam(required = false) Double cellSize,
                                   @RequestParam(required = false) Integer minDevices,
                                   @RequestParam(required = false) Integer hourFrom,
                                   @RequestParam(required = false) Integer hourTo,
                                   @RequestParam(required = false) Integer dayOfWeek,
                                   @RequestParam(required = false) Long tourId) {
        return analytics.heatmap(from, to, cellSize, minDevices, hourFrom, hourTo, dayOfWeek, tourId);
    }

    @GetMapping("/transitions")
    public TransitionResponse transitions(@RequestParam(required = false) LocalDate from,
                                          @RequestParam(required = false) LocalDate to,
                                          @RequestParam(required = false) Integer hourFrom,
                                          @RequestParam(required = false) Integer hourTo,
                                          @RequestParam(required = false) Integer dayOfWeek,
                                          @RequestParam(required = false) Long tourId) {
        return analytics.transitions(from, to, hourFrom, hourTo, dayOfWeek, tourId);
    }

    @GetMapping("/heatmap/export.csv")
    public ResponseEntity<byte[]> exportHeatmap(@RequestParam(required = false) LocalDate from,
                                                @RequestParam(required = false) LocalDate to,
                                                @RequestParam(required = false) Double cellSize,
                                                @RequestParam(required = false) Integer minDevices,
                                                @RequestParam(required = false) Integer hourFrom,
                                                @RequestParam(required = false) Integer hourTo,
                                                @RequestParam(required = false) Integer dayOfWeek,
                                                @RequestParam(required = false) Long tourId) {
        byte[] csv = analytics.exportHeatmapCsv(from, to, cellSize, minDevices,
                hourFrom, hourTo, dayOfWeek, tourId).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"heatmap.csv\"")
                .body(csv);
    }

    @GetMapping("/export.csv")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) LocalDate from,
                                         @RequestParam(required = false) LocalDate to) {
        byte[] csv = analytics.exportCsv(from, to).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"analytics.csv\"")
                .body(csv);
    }
}
