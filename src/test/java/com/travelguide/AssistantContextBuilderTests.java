package com.travelguide;

import com.travelguide.dto.PublishedPoiContent;
import com.travelguide.entity.Poi;
import com.travelguide.entity.PoiStatus;
import com.travelguide.repository.BusStopRepository;
import com.travelguide.repository.PoiRepository;
import com.travelguide.repository.PoiTranslationRepository;
import com.travelguide.repository.TourPoiRepository;
import com.travelguide.repository.TourRepository;
import com.travelguide.service.AssistantContextBuilder;
import com.travelguide.service.PoiService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistantContextBuilderTests {

    @Mock private PoiRepository pois;
    @Mock private PoiTranslationRepository translations;
    @Mock private TourRepository tours;
    @Mock private TourPoiRepository tourPois;
    @Mock private BusStopRepository busStops;
    @Mock private PoiService poiService;

    private AssistantContextBuilder builder;

    @BeforeEach
    void setUp() {
        builder = new AssistantContextBuilder(pois, translations, tours, tourPois, busStops, poiService);
        when(tours.findByStatusOrderByNameAsc(com.travelguide.entity.TourStatus.PUBLISHED))
                .thenReturn(List.of());
        when(busStops.findAllByOrderByNameAsc()).thenReturn(List.of());
    }

    @Test
    void ignoresDraftCurrentPoi() {
        Poi draft = new Poi();
        draft.setName("Draft secret");
        draft.setStatus(PoiStatus.DRAFT);
        when(pois.findById(1L)).thenReturn(Optional.of(draft));
        when(pois.findByStatusOrderByNameAsc(PoiStatus.PUBLISHED)).thenReturn(List.of());

        AssistantContextBuilder.Context context = builder.build("vi", 1L);

        assertFalse(context.block().contains("Draft secret"));
        assertTrue(context.sources().isEmpty());
    }

    @Test
    void usesPublishedSnapshotInsteadOfLiveTranslation() {
        Poi published = new Poi();
        published.setName("Live edited name");
        published.setStatus(PoiStatus.PUBLISHED);
        published.setLatitude(10.76);
        published.setLongitude(106.70);

        PublishedPoiContent.Translation translation =
                new PublishedPoiContent.Translation("vi", "Tên snapshot", "Mô tả snapshot", null);
        PublishedPoiContent.Content snapshot = new PublishedPoiContent.Content(
                "Tên snapshot", 10.76, 106.70, 50, 3, null, 1L, "Phường 1",
                null, null, List.of(translation), List.of(), List.of());

        when(pois.findById(1L)).thenReturn(Optional.of(published));
        when(pois.findByStatusOrderByNameAsc(PoiStatus.PUBLISHED)).thenReturn(List.of(published));
        when(poiService.readPublishedContent(published)).thenReturn(snapshot);
        when(poiService.selectSnapshotTranslation(snapshot.translations(), "vi")).thenReturn(translation);

        AssistantContextBuilder.Context context = builder.build("vi", 1L);

        assertTrue(context.block().contains("Tên snapshot"));
        assertFalse(context.block().contains("Live edited name"));
        assertFalse(context.sources().isEmpty());
    }
}
