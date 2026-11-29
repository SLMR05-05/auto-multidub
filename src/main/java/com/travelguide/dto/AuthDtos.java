package com.travelguide.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank @Size(max = 100) String fullName) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record AuthResponse(String token, String tokenType, Long userId, String email, String fullName, String role) {}

    public record RefreshResponse(String token, String tokenType) {}

    public record ProfileResponse(Long id, String email, String fullName, String avatarUrl, String phone,
                                 boolean emailVerified, String role, java.time.LocalDateTime createdAt,
                                 java.time.LocalDateTime lastLoginAt) {}

    public record ProfileUpdateRequest(@Size(max = 100) String fullName,
                                      @Size(max = 500) String avatarUrl,
                                      @Size(max = 30) String phone) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                       @NotBlank @Size(min = 8, max = 72) String newPassword) {}

    public record ForgotPasswordRequest(@NotBlank @Email String email) {}

    public record ResetPasswordRequest(@NotBlank String token,
                                      @NotBlank @Size(min = 8, max = 72) String newPassword) {}

    public record OAuthRequest(@NotBlank String idToken, String deviceId) {}

    public record FacebookOAuthRequest(@NotBlank String accessToken, String deviceId) {}

    public record FavoritePoiResponse(Long poiId, String poiName, String poiCode, java.time.LocalDateTime createdAt) {}

    public record PlaybackHistoryResponse(String id, Long poiId, String triggerType, String audioMode,
                                         String languageCode, int listenedSeconds, boolean completed,
                                         boolean validListen, java.time.LocalDateTime startTime) {}
}
