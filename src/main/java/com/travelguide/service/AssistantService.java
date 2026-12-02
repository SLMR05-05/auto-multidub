package com.travelguide.service;

import com.travelguide.dto.AssistantDtos.*;
import com.travelguide.entity.ConversationMessage;
import com.travelguide.entity.ConversationSession;
import com.travelguide.entity.Poi;
import com.travelguide.repository.ConversationMessageRepository;
import com.travelguide.repository.ConversationSessionRepository;
import com.travelguide.repository.PoiRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Service
public class AssistantService {

    private final ConversationSessionRepository sessions;
    private final ConversationMessageRepository messages;
    private final PoiRepository pois;

    public AssistantService(ConversationSessionRepository sessions,
                            ConversationMessageRepository messages,
                            PoiRepository pois) {
        this.sessions = sessions;
        this.messages = messages;
        this.pois = pois;
    }

    @Transactional
    public SessionResponse createSession(String deviceId, String languageCode, Long currentPoiId) {
        String lang = (languageCode == null || languageCode.isBlank()) ? "vi" : languageCode;
        ConversationSession s = new ConversationSession();
        s.setDeviceId(deviceId == null || deviceId.isBlank() ? "anonymous" : deviceId);
        s.setLanguageCode(lang);
        if (currentPoiId != null) {
            pois.findById(currentPoiId).ifPresent(s::setCurrentPoi);
        }
        s = sessions.save(s);
        return toSession(s);
    }

    @Transactional(readOnly = true)
    public ConversationHistoryResponse history(Long sessionId) {
        ConversationSession s = sessions.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        List<MessageResponse> msgs = messages.findBySessionIdOrderByCreatedAtAsc(sessionId).stream()
                .map(this::toMessage).toList();
        return new ConversationHistoryResponse(toSession(s), msgs);
    }

    @Transactional
    public MessageResponse reply(Long sessionId, String text, Long currentPoiId, String languageCode) {
        if (text == null || text.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "text is required");
        }
        ConversationSession s = sessions.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        String lang = (languageCode == null || languageCode.isBlank()) ? s.getLanguageCode() : languageCode;
        if (currentPoiId != null) {
            pois.findById(currentPoiId).ifPresent(s::setCurrentPoi);
            s.setLanguageCode(lang);
            sessions.save(s);
        }

        long start = System.currentTimeMillis();
        // persist user message
        ConversationMessage userMsg = new ConversationMessage();
        userMsg.setSession(s);
        userMsg.setSenderType("USER");
        userMsg.setInputType("TEXT");
        userMsg.setContent(text.trim());
        messages.save(userMsg);

        // build answer (template fallback)
        Answer answer = buildAnswer(text.trim(), currentPoiId != null ? currentPoiId : (s.getCurrentPoi() == null ? null : s.getCurrentPoi().getId()), lang);

        ConversationMessage aiMsg = new ConversationMessage();
        aiMsg.setSession(s);
        aiMsg.setSenderType("ASSISTANT");
        aiMsg.setInputType("TEXT");
        aiMsg.setContent(answer.text);
        messages.save(aiMsg);

        long latency = System.currentTimeMillis() - start;
        return new MessageResponse(aiMsg.getId(), "ASSISTANT", "TEXT", answer.text, null,
                aiMsg.getCreatedAt(), answer.sources, latency);
    }

    @Transactional(readOnly = true)
    public ConversationStatsResponse stats() {
        long sessionCount = sessions.count();
        long messageCount = this.messages.count();
        long user = this.messages.findAll().stream().filter(m -> "USER".equals(m.getSenderType())).count();
        long assistant = this.messages.findAll().stream().filter(m -> "ASSISTANT".equals(m.getSenderType())).count();
        java.util.Map<String, Long> langDist = new java.util.HashMap<>();
        for (ConversationSession s : sessions.findAll()) {
            langDist.merge(s.getLanguageCode(), 1L, Long::sum);
        }
        return new ConversationStatsResponse(sessionCount, messageCount, user, assistant, langDist);
    }


    @Transactional(readOnly = true)
    public QuestionStatsResponse topQuestions(LocalDate from, LocalDate to, int limit) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        if (start.isAfter(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must be before or equal to to");
        }
        List<ConversationMessage> userMessages = messages
                .findBySenderTypeAndCreatedAtBetweenOrderByCreatedAtDesc(
                        "USER", start.atStartOfDay(), end.atTime(LocalTime.MAX));

        Map<String, List<ConversationMessage>> grouped = new LinkedHashMap<>();
        for (ConversationMessage message : userMessages) {
            String key = message.getContent() == null ? "" : message.getContent().trim().toLowerCase();
            if (!key.isBlank()) grouped.computeIfAbsent(key, ignored -> new ArrayList<>()).add(message);
        }

        List<TopQuestion> items = grouped.values().stream()
                .sorted((a, b) -> Integer.compare(b.size(), a.size()))
                .limit(Math.min(Math.max(limit, 1), 50))
                .map(group -> {
                    ConversationMessage latest = group.get(0);
                    ConversationSession session = latest.getSession();
                    Poi poi = session == null ? null : session.getCurrentPoi();
                    return new TopQuestion(latest.getContent().trim(), group.size(),
                            session == null ? null : session.getLanguageCode(),
                            poi == null ? null : poi.getId(), poi == null ? null : poi.getName());
                })
                .toList();

        Map<String, Long> byLanguage = new LinkedHashMap<>();
        Map<String, Long> byPoi = new LinkedHashMap<>();
        for (ConversationMessage message : userMessages) {
            ConversationSession session = message.getSession();
            if (session != null) {
                byLanguage.merge(session.getLanguageCode(), 1L, Long::sum);
                Poi poi = session.getCurrentPoi();
                byPoi.merge(poi == null ? "Không gắn POI" : poi.getName(), 1L, Long::sum);
            }
        }
        return new QuestionStatsResponse(items, byLanguage, byPoi);
    }

    @Transactional
    public void endSession(Long sessionId) {
        ConversationSession s = sessions.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        s.setEndedAt(LocalDateTime.now());
        sessions.save(s);
    }

    private Answer buildAnswer(String question, Long poiId, String lang) {
        List<SourceRef> sources = new java.util.ArrayList<>();
        StringBuilder sb = new StringBuilder();
        if (poiId != null) {
            Poi poi = pois.findById(poiId).orElse(null);
            if (poi != null) {
                sb.append(poi.getName()).append(": ");
                // use first translation available
                // no direct translation repo here; keep minimal
                sb.append("điểm tham quan tại ").append(poi.getLatitude()).append(", ").append(poi.getLongitude())
                        .append(", bán kính ").append(poi.getRadiusMeters()).append("m, ưu tiên ").append(poi.getPriority()).append(".");
                sources.add(new SourceRef(poi.getId(), poi.getName(), "Thông tin POI"));
            }
        }
        String q = question.toLowerCase();
        if (q.contains("ăn") || q.contains("ngon") || q.contains("food")) {
            sb.append(" Gợi ý: khu vực Quận 4 có nhiều món ốc, phá lấu, súp cua quanh Vĩnh Khánh và Xóm Chiếu.");
        }
        if (sb.length() == 0) {
            sb.append("Xin chào! Tôi là trợ lý du lịch. Hãy hỏi về các điểm tham quan, ẩm thực hoặc tuyến xe buýt tại Quận 4.");
        }
        // language hint
        if (!"vi".equalsIgnoreCase(lang)) {
            sb.append(" (Trả lời đang ở chế độ mẫu; LLM đa ngữ sẽ được bật khi cấu hình provider.)");
        }
        return new Answer(sb.toString(), sources);
    }

    private record Answer(String text, List<SourceRef> sources) {}

    private SessionResponse toSession(ConversationSession s) {
        return new SessionResponse(s.getId(), s.getDeviceId(),
                s.getCurrentPoi() == null ? null : s.getCurrentPoi().getId(),
                s.getLanguageCode(), s.getSessionTitle(), s.getStartedAt(), s.getEndedAt());
    }

    private MessageResponse toMessage(ConversationMessage m) {
        return new MessageResponse(m.getId(), m.getSenderType(), m.getInputType(), m.getContent(),
                m.getAudioUrl(), m.getCreatedAt(), List.of(), 0);
    }
}