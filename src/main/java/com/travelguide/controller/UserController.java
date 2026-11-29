package com.travelguide.controller;

import com.travelguide.dto.AuthDtos.*;
import com.travelguide.dto.PoiDtos.Summary;
import com.travelguide.entity.Poi;
import com.travelguide.repository.PlaybackLogRepository;
import com.travelguide.repository.PoiRepository;
import com.travelguide.service.AuthService;
import com.travelguide.service.CurrentUserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/v1/user")
@PreAuthorize("hasRole('USER')")
public class UserController {

    private final CurrentUserService currentUser;
    private final AuthService auth;
    private final PoiRepository pois;
    private final PlaybackLogRepository playbackLogs;

    public UserController(CurrentUserService currentUser, AuthService auth, PoiRepository pois,
                          PlaybackLogRepository playbackLogs) {
        this.currentUser = currentUser;
        this.auth = auth;
        this.pois = pois;
        this.playbackLogs = playbackLogs;
    }

    @GetMapping("/profile")
    public ProfileResponse profile() {
        return auth.profile(currentUser.get().getId());
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(@RequestBody ProfileUpdateRequest request) {
        return auth.updateProfile(currentUser.get().getId(), request);
    }

    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@RequestBody ChangePasswordRequest request) {
        auth.changePassword(currentUser.get().getId(), request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/favorites")
    public List<FavoritePoiResponse> favorites() {
        List<Long> ids = auth.favoritePoiIds(currentUser.get().getId());
        return ids.stream().map(id -> {
            Poi poi = pois.findById(id).orElse(null);
            return new FavoritePoiResponse(id,
                    poi == null ? null : poi.getName(),
                    poi == null ? null : poi.getCode(),
                    null);
        }).toList();
    }

    @PostMapping("/favorites/{poiId}")
    public ResponseEntity<Void> addFavorite(@PathVariable Long poiId) {
        auth.addFavorite(currentUser.get().getId(), poiId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/favorites/{poiId}")
    public ResponseEntity<Void> removeFavorite(@PathVariable Long poiId) {
        auth.removeFavorite(currentUser.get().getId(), poiId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/history")
    public List<PlaybackHistoryResponse> history() {
        Long userId = currentUser.get().getId();
        return playbackLogs.findByUserIdOrderByStartTimeDesc(userId).stream()
                .map(l -> new PlaybackHistoryResponse(l.getId(), l.getPoiId(), l.getTriggerType().name(),
                        l.getAudioMode().name(), l.getLanguageCode(), l.getListenedSeconds(),
                        l.isCompleted(), l.isValidListen(), l.getStartTime()))
                .toList();
    }

    @DeleteMapping("/account")
    public ResponseEntity<Void> deleteAccount() {
        auth.deleteAccount(currentUser.get().getId());
        return ResponseEntity.noContent().build();
    }
}