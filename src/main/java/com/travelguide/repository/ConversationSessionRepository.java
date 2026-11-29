package com.travelguide.repository;

import com.travelguide.entity.ConversationSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConversationSessionRepository extends JpaRepository<ConversationSession, Long> {
    List<ConversationSession> findByDeviceIdOrderByStartedAtDesc(String deviceId);
}