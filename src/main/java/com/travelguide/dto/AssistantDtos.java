package com.travelguide.dto;

import java.time.LocalDateTime;
import java.util.List;

public class AssistantDtos {

    public record CreateSessionRequest(String deviceId, String languageCode, Long currentPoiId) {}

    public record SessionResponse(Long id, String deviceId, Long currentPoiId, String languageCode,
                                 String sessionTitle, LocalDateTime startedAt, LocalDateTime endedAt) {}

    public record MessageRequest(String text, Long currentPoiId, String languageCode) {}

    public record SourceRef(Long poiId, String poiName, String snippet) {}

    public record MessageResponse(Long id, String senderType, String inputType, String content,
                                 String audioUrl, LocalDateTime createdAt, List<SourceRef> sources,
                                 long latencyMs) {}

    public record ConversationHistoryResponse(SessionResponse session, List<MessageResponse> messages) {}

    public record ConversationStatsResponse(long sessions, long messages, long userMessages,
                                           long assistantMessages, java.util.Map<String, Long> languageDistribution) {}

    public record TopQuestion(String text, long count, String languageCode, Long poiId, String poiName) {}

    public record QuestionStatsResponse(List<TopQuestion> items, java.util.Map<String, Long> byLanguage,
                                        java.util.Map<String, Long> byPoi) {}
}