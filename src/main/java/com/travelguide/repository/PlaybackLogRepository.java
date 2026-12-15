package com.travelguide.repository;

import com.travelguide.dto.AnalyticsDtos.ListenSpot;
import com.travelguide.entity.PlaybackLog;
import com.travelguide.entity.TriggerType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PlaybackLogRepository extends JpaRepository<PlaybackLog, String> {

    // Playback timestamps are UTC. Filter the indexed range in UTC, then evaluate
    // the optional clock and weekday filters in Vietnam time (UTC+7).
    @Query("""
            select p.id as poiId, p.name as poiName, p.latitude as latitude,
                   p.longitude as longitude, count(l) as listens
            from PlaybackLog l join Poi p on p.id = l.poiId
            where l.startTime >= :start and l.startTime < :end
              and (:tourId is null or exists (select tp.id from TourPoi tp
                   where tp.tour.id = :tourId and tp.poi.id = p.id))
              and (:firstHour is null or hour(timestampadd(hour, 7, l.startTime)) >= :firstHour)
              and (:lastHour is null or hour(timestampadd(hour, 7, l.startTime)) <= :lastHour)
              and (:weekday is null or dayofweek(timestampadd(hour, 7, l.startTime)) = :weekday)
            group by p.id, p.name, p.latitude, p.longitude
            order by count(l) desc, p.id
            """)
    List<ListenSpot> countListensByPoi(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                       @Param("firstHour") Integer firstHour, @Param("lastHour") Integer lastHour,
                                       @Param("weekday") Integer weekday, @Param("tourId") Long tourId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from PlaybackLog l where l.id = :id")
    Optional<PlaybackLog> lockById(@Param("id") String id);

    List<PlaybackLog> findByStartTimeBetweenOrderByStartTimeAsc(LocalDateTime from, LocalDateTime to);

    List<PlaybackLog> findByDeviceIdOrderByStartTimeAsc(String deviceId);

    List<PlaybackLog> findByUserIdOrderByStartTimeDesc(Long userId);

    long deleteByStartTimeBefore(LocalDateTime cutoff);

    long countByDeviceId(String deviceId);

    long countByQrIdAndTriggerType(Long qrId, TriggerType triggerType);

    void deleteByDeviceId(String deviceId);

    @Query("""
            select l from PlaybackLog l
            where (:poiId is null or l.poiId = :poiId)
              and (:triggerType is null or l.triggerType = :triggerType)
              and (:languageCode is null or l.languageCode = :languageCode)
              and (:from is null or l.startTime >= :from)
              and (:to is null or l.startTime < :to)
            """)
    Page<PlaybackLog> search(@Param("poiId") Long poiId,
                            @Param("triggerType") TriggerType triggerType,
                            @Param("languageCode") String languageCode,
                            @Param("from") LocalDateTime from,
                            @Param("to") LocalDateTime to,
                            Pageable pageable);
}
