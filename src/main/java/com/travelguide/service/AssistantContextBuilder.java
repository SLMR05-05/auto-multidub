package com.travelguide.service;

import com.travelguide.dto.AssistantDtos.SourceRef;
import com.travelguide.dto.PublishedPoiContent;
import com.travelguide.entity.BusStop;
import com.travelguide.entity.Poi;
import com.travelguide.entity.PoiStatus;
import com.travelguide.entity.PoiTranslation;
import com.travelguide.entity.Tour;
import com.travelguide.entity.TourPoi;
import com.travelguide.entity.TourStatus;
import com.travelguide.repository.BusStopRepository;
import com.travelguide.repository.PoiRepository;
import com.travelguide.repository.PoiTranslationRepository;
import com.travelguide.repository.TourPoiRepository;
import com.travelguide.repository.TourRepository;
import com.travelguide.util.GeoUtils;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Builds the small, published-only context block sent to the LLM.
 * Draft/ready POI content must never reach a public visitor.
 */
@Service
public class AssistantContextBuilder {

    private static final int MAX_CONTEXT_CHARS = 6000;
    private static final int MAX_SOURCES = 5;

    public record Context(String block, List<SourceRef> sources) {
    }

    private record PoiText(String name, String description, double latitude, double longitude,
                           String wardName) {
    }

    private record PoiEntry(Poi poi, PoiText text) {
    }

    private final PoiRepository pois;
    private final PoiTranslationRepository translations;
    private final TourRepository tours;
    private final TourPoiRepository tourPois;
    private final BusStopRepository busStops;
    private final PoiService poiService;

    public AssistantContextBuilder(PoiRepository pois,
                                   PoiTranslationRepository translations,
                                   TourRepository tours,
                                   TourPoiRepository tourPois,
                                   BusStopRepository busStops,
                                   PoiService poiService) {
        this.pois = pois;
        this.translations = translations;
        this.tours = tours;
        this.tourPois = tourPois;
        this.busStops = busStops;
        this.poiService = poiService;
    }

    public Context build(String languageCode, Long currentPoiId) {
        String language = normalize(languageCode);
        StringBuilder sb = new StringBuilder();
        Set<Long> sourceIds = new LinkedHashSet<>();
        List<SourceRef> sources = new ArrayList<>();

        Poi current = currentPoiId == null ? null : pois.findById(currentPoiId)
                .filter(poi -> poi.getStatus() == PoiStatus.PUBLISHED)
                .orElse(null);
        PoiText currentText = current == null ? null : describe(current, language);
        if (current != null && currentText != null) {
            append(sb, "POI hiện tại: " + currentText.name()
                    + (currentText.wardName() == null ? "" : " | phường: " + currentText.wardName())
                    + " | toạ độ: " + currentText.latitude() + "," + currentText.longitude()
                    + "\n");
            appendDesc(sb, currentText.description(), 800);
            addSource(sources, sourceIds, current.getId(), currentText.name(), "Điểm tham quan hiện tại");
        }

        List<Poi> published = new ArrayList<>(pois.findByStatusOrderByNameAsc(PoiStatus.PUBLISHED));
        if (current != null) {
            published.removeIf(poi -> java.util.Objects.equals(poi.getId(), current.getId()));
        }
        List<PoiEntry> nearby = nearby(published, currentText, current == null ? 8 : 6, language);
        if (!nearby.isEmpty()) {
            append(sb, "Các điểm tham quan khác:\n");
            for (PoiEntry entry : nearby) {
                PoiText text = entry.text();
                String distance = currentText == null ? ""
                        : " | cách " + Math.round(GeoUtils.distanceMeters(
                        currentText.latitude(), currentText.longitude(),
                        text.latitude(), text.longitude())) + "m";
                append(sb, "- " + text.name() + distance + "\n");
                appendDesc(sb, text.description(), 200);
                addSource(sources, sourceIds, entry.poi().getId(), text.name(), "Điểm tham quan lân cận");
            }
        }

        List<Tour> publishedTours = tours.findByStatusOrderByNameAsc(TourStatus.PUBLISHED);
        if (!publishedTours.isEmpty()) {
            append(sb, "Tuyến tour đang mở:\n");
            for (Tour tour : publishedTours.stream().limit(5).toList()) {
                List<TourPoi> members = tourPois.findByTourIdOrderByOrderIndexAsc(tour.getId());
                String poiNames = members.stream()
                        .map(TourPoi::getPoi)
                        .filter(poi -> poi.getStatus() == PoiStatus.PUBLISHED)
                        .map(Poi::getName)
                        .reduce((a, b) -> a + ", " + b)
                        .orElse("");
                append(sb, "- " + tour.getName() + (poiNames.isBlank() ? "" : ": " + poiNames) + "\n");
                appendDesc(sb, tour.getDescription(), 200);
            }
        }

        List<BusStop> stops = busStops.findAllByOrderByNameAsc();
        if (!stops.isEmpty()) {
            List<BusStop> selected = (currentText == null ? stops.stream()
                    : stops.stream().sorted(Comparator.comparingDouble(stop -> GeoUtils.distanceMeters(
                    currentText.latitude(), currentText.longitude(),
                    stop.getLatitude(), stop.getLongitude()))))
                    .limit(4)
                    .toList();
            append(sb, "Trạm xe buýt gần đây:\n");
            for (BusStop stop : selected) {
                append(sb, "- " + stop.getName()
                        + (stop.getNote() == null || stop.getNote().isBlank() ? "" : " (" + stop.getNote() + ")")
                        + "\n");
            }
        }

        return new Context(sb.toString().trim(), List.copyOf(sources));
    }

    public String systemPrompt(String languageCode) {
        String language = normalize(languageCode);
        String languageName = switch (language) {
            case "vi" -> "tiếng Việt";
            case "en" -> "tiếng Anh";
            case "zh" -> "tiếng Trung";
            case "ja" -> "tiếng Nhật";
            case "ko" -> "tiếng Hàn";
            case "th" -> "tiếng Thái";
            case "fr" -> "tiếng Pháp";
            default -> language;
        };
        return "Bạn là trợ lý du lịch ảo tại Quận 4, TP. Hồ Chí Minh.\n"
                + "Trả lời bằng " + languageName + " (" + language + ").\n"
                + "Xưng \"tôi\", ngắn gọn, thân thiện, tối đa 120 từ, phù hợp để đọc thành tiếng.\n"
                + "Chỉ dùng thông tin trong NGỮ CẢNH bên dưới. Không bịa giờ mở cửa, giá vé, "
                + "lịch sử hay địa điểm không có trong ngữ cảnh.\n"
                + "Nếu ngữ cảnh không có thông tin, nói rõ là chưa có dữ liệu và gợi ý câu hỏi khác.\n"
                + "Chỉ trả lời về du lịch, ẩm thực, di chuyển, văn hoá tại Quận 4.";
    }

    private List<PoiEntry> nearby(List<Poi> published, PoiText current, int limit, String language) {
        if (published.isEmpty()) {
            return List.of();
        }
        List<PoiEntry> entries = published.stream()
                .map(poi -> new PoiEntry(poi, describe(poi, language)))
                .toList();
        if (current == null) {
            return entries.stream()
                    .sorted(Comparator.comparingInt(entry -> -entry.poi().getPriority()))
                    .limit(limit)
                    .toList();
        }
        return entries.stream()
                .sorted(Comparator.comparingDouble(entry -> GeoUtils.distanceMeters(
                        current.latitude(), current.longitude(),
                        entry.text().latitude(), entry.text().longitude())))
                .limit(limit)
                .toList();
    }

    private PoiText describe(Poi poi, String language) {
        PublishedPoiContent.Content snapshot = poiService.readPublishedContent(poi);
        if (snapshot != null) {
            PublishedPoiContent.Translation selected =
                    poiService.selectSnapshotTranslation(snapshot.translations(), language);
            String name = selected == null ? snapshot.name() : selected.name();
            String description = selected == null ? null : selected.description();
            return new PoiText(name, description, snapshot.latitude(), snapshot.longitude(),
                    snapshot.wardName());
        }
        List<PoiTranslation> available = translations.findByPoiId(poi.getId());
        PoiTranslation selected = poiService.selectTranslation(available, language);
        return new PoiText(selected == null ? poi.getName() : selected.getName(),
                selected == null ? null : selected.getDescription(),
                poi.getLatitude(), poi.getLongitude(),
                poi.getWard() == null ? null : poi.getWard().getName());
    }

    private void appendDesc(StringBuilder sb, String description, int max) {
        if (description == null || description.isBlank()) {
            return;
        }
        String clipped = description.trim();
        if (clipped.length() > max) {
            clipped = clipped.substring(0, max);
        }
        append(sb, "  " + clipped + "\n");
    }

    private void append(StringBuilder sb, String text) {
        if (sb.length() >= MAX_CONTEXT_CHARS) {
            return;
        }
        int remaining = MAX_CONTEXT_CHARS - sb.length();
        sb.append(text, 0, Math.min(text.length(), remaining));
    }

    private void addSource(List<SourceRef> sources, Set<Long> ids, Long poiId,
                           String name, String snippet) {
        if (sources.size() >= MAX_SOURCES || !ids.add(poiId)) {
            return;
        }
        sources.add(new SourceRef(poiId, name, snippet));
    }

    private String normalize(String languageCode) {
        if (languageCode == null || languageCode.isBlank()) {
            return "vi";
        }
        return languageCode.trim().toLowerCase(Locale.ROOT);
    }
}
