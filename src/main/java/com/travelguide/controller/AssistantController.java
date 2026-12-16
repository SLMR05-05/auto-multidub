package com.travelguide.controller;

import com.travelguide.dto.AssistantDtos.*;
import com.travelguide.service.AssistantService;
import com.travelguide.service.TranscriptionService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
public class AssistantController {

    private final AssistantService service;
    private final TranscriptionService transcription;

    public AssistantController(AssistantService service, TranscriptionService transcription) {
        this.service = service;
        this.transcription = transcription;
    }

    @PostMapping("/api/v1/app/assistant/sessions")
    public SessionResponse createSession(@RequestBody(required = false) CreateSessionRequest request) {
        CreateSessionRequest r = request == null ? new CreateSessionRequest(null, "vi", null) : request;
        return service.createSession(r.deviceId(), r.languageCode(), r.currentPoiId());
    }

    @GetMapping("/api/v1/app/assistant/sessions/{id}")
    public ConversationHistoryResponse history(@PathVariable Long id) {
        return service.history(id);
    }

    @PostMapping("/api/v1/app/assistant/sessions/{id}/messages")
    public MessageResponse message(@PathVariable Long id, @Valid @RequestBody MessageRequest request) {
        return service.reply(id, request.text(), request.currentPoiId(), request.languageCode());
    }

    @PostMapping(value = "/api/v1/app/assistant/sessions/{id}/messages/stream", produces = "text/event-stream")
    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter stream(
            @PathVariable Long id, @Valid @RequestBody MessageRequest request) {
        org.springframework.web.servlet.mvc.method.annotation.SseEmitter emitter =
                new org.springframework.web.servlet.mvc.method.annotation.SseEmitter(90000L);
        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                com.travelguide.dto.AssistantDtos.MessageResponse response =
                        service.reply(id, request.text(), request.currentPoiId(), request.languageCode());
                String text = response.content().replace('\n', ' ').replace('\r', ' ');
                // ponytail: provider answers once, then chunks. Real token streaming is the upgrade.
                int chunkSize = 40;
                for (int i = 0; i < text.length(); i += chunkSize) {
                    String chunk = text.substring(i, Math.min(i + chunkSize, text.length()));
                    emitter.send(org.springframework.web.servlet.mvc.method.annotation.SseEmitter.event()
                            .name("token").data(chunk));
                    Thread.sleep(30);
                }
                emitter.send(org.springframework.web.servlet.mvc.method.annotation.SseEmitter.event()
                        .name("done").data(response.id()));
                emitter.complete();
            } catch (Exception e) {
                emitter.completeWithError(e);
            }
        });
        return emitter;
    }

    @DeleteMapping("/api/v1/app/assistant/sessions/{id}")
    public void end(@PathVariable Long id) {
        service.endSession(id);
    }

    @PostMapping(value = "/api/v1/app/assistant/transcribe", consumes = "multipart/form-data")
    public java.util.Map<String, String> transcribe(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam(value = "languageCode", required = false) String languageCode) {
        String text = transcription.transcribe(file, languageCode);
        return java.util.Map.of("text", text);
    }

    @GetMapping("/api/v1/admin/assistant/stats")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public ConversationStatsResponse stats() {
        return service.stats();
    }

    @GetMapping("/api/v1/admin/assistant/questions")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public QuestionStatsResponse questions(
            @RequestParam(required = false) java.time.LocalDate from,
            @RequestParam(required = false) java.time.LocalDate to,
            @RequestParam(defaultValue = "10") int limit) {
        return service.topQuestions(from, to, limit);
    }
}