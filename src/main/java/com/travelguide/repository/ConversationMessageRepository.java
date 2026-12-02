package com.travelguide.repository;

import com.travelguide.entity.ConversationMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ConversationMessageRepository extends JpaRepository<ConversationMessage, Long> {
    List<ConversationMessage> findBySessionIdOrderByCreatedAtAsc(Long sessionId);

    List<ConversationMessage> findBySenderTypeAndCreatedAtBetweenOrderByCreatedAtDesc(
            String senderType, LocalDateTime from, LocalDateTime to);
}