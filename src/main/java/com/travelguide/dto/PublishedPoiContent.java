package com.travelguide.dto;

import java.util.List;

/**
 * Immutable snapshot of the content visitors may see. Live POI tables keep
 * editor changes until the next publish replaces this snapshot.
 */
public class PublishedPoiContent {

    public record Translation(String languageCode, String name, String description, String ttsScript) {
    }

    public record Content(
            String name,
            double latitude,
            double longitude,
            int radiusMeters,
            int priority,
            Integer cooldownMinutes,
            Long wardId,
            String wardName,
            Long busStopId,
            String busStopName,
            List<Translation> translations,
            List<PoiDtos.AudioResponse> audios,
            List<PoiDtos.ImageResponse> images
    ) {
    }
}
