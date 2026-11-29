package com.travelguide.service;

import com.travelguide.dto.AuthDtos.*;
import com.travelguide.dto.PoiDtos.Summary;
import com.travelguide.entity.AppUser;
import com.travelguide.entity.Poi;
import com.travelguide.entity.RefreshToken;
import com.travelguide.entity.Role;
import com.travelguide.entity.UserFavorite;
import com.travelguide.entity.PasswordResetToken;
import com.travelguide.repository.PoiRepository;
import com.travelguide.repository.RefreshTokenRepository;
import com.travelguide.repository.UserFavoriteRepository;
import com.travelguide.repository.UserRepository;
import com.travelguide.repository.PasswordResetTokenRepository;
import com.travelguide.security.JwtService;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import com.travelguide.service.DeviceService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final int ACCESS_EXPIRY_MINUTES = 30;
    private static final int REFRESH_EXPIRY_DAYS = 30;
    private static final int RESET_TOKEN_EXPIRY_MINUTES = 30;

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final UserFavoriteRepository favorites;
    private final PasswordResetTokenRepository resetTokens;
    private final PoiRepository pois;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final ObjectMapper objectMapper;
    private final DeviceService devices;

    public AuthService(UserRepository users,
                      RefreshTokenRepository refreshTokens,
                      UserFavoriteRepository favorites,
                      PasswordResetTokenRepository resetTokens,
                      PoiRepository pois,
                      PasswordEncoder encoder,
                      JwtService jwt,
                      ObjectMapper objectMapper,
                      DeviceService devices) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.favorites = favorites;
        this.resetTokens = resetTokens;
        this.pois = pois;
        this.encoder = encoder;
        this.jwt = jwt;
        this.objectMapper = objectMapper;
        this.devices = devices;
    }

    // ------------------------------------------------------------------ register / login

    @Transactional
    public AuthResult register(RegisterRequest request, String deviceId, String userAgent) {
        if (users.existsByEmail(request.email().toLowerCase().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        AppUser user = new AppUser();
        user.setEmail(request.email().toLowerCase().trim());
        user.setPassword(encoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setRole(Role.USER);
        user = users.save(user);
        devices.linkToUser(deviceId, user.getId());
        return issueTokens(user, deviceId, userAgent);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResult login(LoginRequest request, String deviceId, String userAgent) {
        AppUser user = users.findByEmailForUpdate(request.email().toLowerCase().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));

        if (user.getDeletedAt() != null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is disabled");
        }
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.LOCKED,
                    "Account is temporarily locked. Try again after " + user.getLockedUntil());
        }

        if (!encoder.matches(request.password(), user.getPassword())) {
            user.setFailedLoginAttempts(user.getFailedLoginAttempts() + 1);
            if (user.getFailedLoginAttempts() >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(LocalDateTime.now().plusMinutes(LOCK_MINUTES));
                user.setFailedLoginAttempts(0);
            }
            users.save(user);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(LocalDateTime.now());
        users.save(user);
        devices.linkToUser(deviceId, user.getId());
        return issueTokens(user, deviceId, userAgent);
    }

    // ------------------------------------------------------------------ google oauth

    @Transactional
    public AuthResult loginWithGoogle(String idToken, String deviceId, String userAgent) {
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idToken is required");
        }
        JsonNode info;
        try {
            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            java.net.http.HttpRequest req = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create("https://oauth2.googleapis.com/tokeninfo?id_token=" + idToken))
                    .GET().build();
            java.net.http.HttpResponse<String> resp = client.send(req, java.net.http.HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google ID token");
            }
            info = objectMapper.readTree(resp.body());
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Cannot verify Google token");
        }

        String email = info.path("email").asText(null);
        String googleSub = info.path("sub").asText(null);
        String name = info.path("name").asText(null);
        String picture = info.path("picture").asText(null);
        if (email == null || googleSub == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token payload");
        }
        if (!info.path("email_verified").asBoolean(false)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google email not verified");
        }

        AppUser user = users.findByEmail(email.toLowerCase().trim()).orElse(null);
        if (user == null) {
            user = new AppUser();
            user.setEmail(email.toLowerCase().trim());
            user.setPassword(encoder.encode(UUID.randomUUID().toString()));
            user.setFullName(name == null || name.isBlank() ? email : name);
            user.setAvatarUrl(picture);
            user.setEmailVerified(true);
            user.setRole(Role.USER);
            user = users.save(user);
        } else {
            if (user.getDeletedAt() != null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account unavailable");
            }
            if (user.getFullName() == null || user.getFullName().isBlank()) user.setFullName(name);
            if (user.getAvatarUrl() == null) user.setAvatarUrl(picture);
            user.setEmailVerified(true);
            user.setLastLoginAt(LocalDateTime.now());
            users.save(user);
        }
        user.setLastLoginAt(LocalDateTime.now());
        users.save(user);
        devices.linkToUser(deviceId, user.getId());
        return issueTokens(user, deviceId, userAgent);
    }

    // ------------------------------------------------------------------ apple oauth

    @Transactional
    public AuthResult loginWithApple(String idToken, String deviceId, String userAgent) {
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idToken is required");
        }
        Jwt jwtToken;
        try {
            NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri("https://appleid.apple.com/auth/keys").build();
            jwtToken = decoder.decode(idToken);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Apple ID token");
        }
        String sub = jwtToken.getSubject();
        String email = jwtToken.getClaimAsString("email");
        if (sub == null || sub.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Apple token payload");
        }
        Object verified = jwtToken.getClaim("email_verified");
        boolean emailVerified = verified == null || "true".equalsIgnoreCase(String.valueOf(verified));
        if (email == null || email.isBlank()) {
            email = sub + "@apple.local";
        }
        return upsertSocialUser("APPLE", sub, email, null, emailVerified, deviceId, userAgent);
    }

    // ------------------------------------------------------------------ facebook oauth

    @Transactional
    public AuthResult loginWithFacebook(String accessToken, String deviceId, String userAgent) {
        if (accessToken == null || accessToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "accessToken is required");
        }
        JsonNode info;
        try {
            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            java.net.http.HttpRequest req = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create("https://graph.facebook.com/me?fields=id,name,email,picture&access_token=" + accessToken))
                    .GET().build();
            java.net.http.HttpResponse<String> resp = client.send(req, java.net.http.HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Facebook access token");
            }
            info = objectMapper.readTree(resp.body());
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Cannot verify Facebook token");
        }
        String fbId = info.path("id").asText(null);
        String name = info.path("name").asText(null);
        String email = info.path("email").asText(null);
        String picture = info.path("picture").path("data").path("url").asText(null);
        if (fbId == null || fbId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Facebook token payload");
        }
        if (email == null || email.isBlank()) {
            email = fbId + "@facebook.local";
        }
        return upsertSocialUser("FACEBOOK", fbId, email, name, true, deviceId, userAgent, picture);
    }

    // ------------------------------------------------------------------ social upsert helper

    private AuthResult upsertSocialUser(String provider, String providerUserId, String email,
                                       String name, boolean emailVerified, String deviceId, String userAgent) {
        return upsertSocialUser(provider, providerUserId, email, name, emailVerified, deviceId, userAgent, null);
    }

    private AuthResult upsertSocialUser(String provider, String providerUserId, String email,
                                       String name, boolean emailVerified, String deviceId, String userAgent,
                                       String avatarUrl) {
        AppUser user = users.findByEmail(email.toLowerCase().trim()).orElse(null);
        if (user == null) {
            user = new AppUser();
            user.setEmail(email.toLowerCase().trim());
            user.setPassword(encoder.encode(java.util.UUID.randomUUID().toString()));
            user.setFullName(name == null || name.isBlank() ? email : name);
            user.setAvatarUrl(avatarUrl);
            user.setEmailVerified(emailVerified);
            user.setRole(Role.USER);
            user = users.save(user);
        } else {
            if (user.getDeletedAt() != null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account unavailable");
            }
            if (user.getFullName() == null || user.getFullName().isBlank()) user.setFullName(name);
            if (user.getAvatarUrl() == null) user.setAvatarUrl(avatarUrl);
            user.setEmailVerified(emailVerified || user.isEmailVerified());
            user.setLastLoginAt(java.time.LocalDateTime.now());
            users.save(user);
        }
        user.setLastLoginAt(java.time.LocalDateTime.now());
        users.save(user);
        devices.linkToUser(deviceId, user.getId());
        return issueTokens(user, deviceId, userAgent);
    }

    // ------------------------------------------------------------------ refresh / logout

    @Transactional
    public AuthResult refresh(String rawRefreshToken, String deviceId, String userAgent) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing refresh token");
        }
        String hash = sha256(rawRefreshToken);
        RefreshToken stored = refreshTokens.findByTokenHash(hash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        if (stored.isRevoked()) {
            // reuse detection: revoke entire family
            refreshTokens.revokeFamily(stored.getFamilyId(), LocalDateTime.now());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token reuse detected");
        }
        if (stored.isExpired()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired");
        }

        AppUser user = users.findById(stored.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (user.getDeletedAt() != null || !user.isActive()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account unavailable");
        }

        // rotate: revoke old, issue new in same family
        stored.setRevokedAt(LocalDateTime.now());
        refreshTokens.save(stored);

        return issueTokens(user, deviceId, userAgent, stored.getFamilyId());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        String hash = sha256(rawRefreshToken);
        refreshTokens.findByTokenHash(hash).ifPresent(t -> {
            t.setRevokedAt(LocalDateTime.now());
            refreshTokens.save(t);
        });
    }

    @Transactional
    public void logoutAll(Long userId) {
        refreshTokens.revokeAllByUserId(userId, LocalDateTime.now());
    }

    // ------------------------------------------------------------------ issue tokens

    private AuthResult issueTokens(AppUser user, String deviceId, String userAgent) {
        return issueTokens(user, deviceId, userAgent, UUID.randomUUID().toString());
    }

    private AuthResult issueTokens(AppUser user, String deviceId, String userAgent, String familyId) {
        String accessToken = jwt.generateToken(user.getEmail(), user.getId(), user.getRole().name());
        String rawRefresh = newRefreshToken();
        RefreshToken rt = new RefreshToken();
        rt.setUserId(user.getId());
        rt.setTokenHash(sha256(rawRefresh));
        rt.setFamilyId(familyId);
        rt.setDeviceId(deviceId);
        rt.setUserAgent(userAgent);
        rt.setExpiresAt(LocalDateTime.now().plusDays(REFRESH_EXPIRY_DAYS));
        refreshTokens.save(rt);
        return new AuthResult(accessToken, "Bearer", user.getId(), user.getEmail(),
                user.getFullName(), user.getRole().name(), rawRefresh);
    }

    // ------------------------------------------------------------------ profile

    @Transactional(readOnly = true)
    public ProfileResponse profile(Long userId) {
        AppUser user = findActive(userId);
        return new ProfileResponse(user.getId(), user.getEmail(), user.getFullName(),
                user.getAvatarUrl(), user.getPhone(), user.isEmailVerified(),
                user.getRole().name(), user.getCreatedAt(), user.getLastLoginAt());
    }

    @Transactional
    public ProfileResponse updateProfile(Long userId, ProfileUpdateRequest request) {
        AppUser user = findActive(userId);
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl().isBlank() ? null : request.avatarUrl().trim());
        }
        if (request.phone() != null) {
            user.setPhone(request.phone().isBlank() ? null : request.phone().trim());
        }
        users.save(user);
        return profile(userId);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        AppUser user = findActive(userId);
        if (!encoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Current password is incorrect");
        }
        user.setPassword(encoder.encode(request.newPassword()));
        users.save(user);
        refreshTokens.revokeAllByUserId(userId, LocalDateTime.now());
    }

    // ------------------------------------------------------------------ favorites

    @Transactional(readOnly = true)
    public List<Long> favoritePoiIds(Long userId) {
        return favorites.findPoiIdsByUserId(userId);
    }

    @Transactional
    public void addFavorite(Long userId, Long poiId) {
        findActive(userId);
        Poi poi = pois.findById(poiId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "POI not found"));
        if (favorites.existsByUserIdAndPoiId(userId, poiId)) return;
        UserFavorite f = new UserFavorite();
        f.setUserId(userId);
        f.setPoiId(poiId);
        favorites.save(f);
    }

    @Transactional
    public void removeFavorite(Long userId, Long poiId) {
        favorites.deleteByUserIdAndPoiId(userId, poiId);
    }

    // ------------------------------------------------------------------ password reset

    @Transactional
    public void requestPasswordReset(String email) {
        users.findByEmail(email.toLowerCase().trim()).ifPresent(user -> {
            if (user.getDeletedAt() != null) return;
            resetTokens.deleteByUserId(user.getId());
            String raw = newResetToken();
            PasswordResetToken t = new PasswordResetToken();
            t.setUserId(user.getId());
            t.setTokenHash(sha256(raw));
            t.setExpiresAt(LocalDateTime.now().plusMinutes(RESET_TOKEN_EXPIRY_MINUTES));
            resetTokens.save(t);
            // In production send email; for dev log the token.
            System.out.println("PASSWORD RESET TOKEN (dev): " + raw + " for " + user.getEmail());
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Token is required");
        }
        PasswordResetToken t = resetTokens.findByTokenHash(sha256(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid token"));
        if (t.isUsed() || t.isExpired()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Token expired or used");
        }
        AppUser user = findActive(t.getUserId());
        user.setPassword(encoder.encode(newPassword));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        users.save(user);
        t.setUsedAt(LocalDateTime.now());
        resetTokens.save(t);
        refreshTokens.revokeAllByUserId(user.getId(), LocalDateTime.now());
    }

    // ------------------------------------------------------------------ account deletion

    @Transactional
    public void deleteAccount(Long userId) {
        AppUser user = findActive(userId);
        user.setDeletedAt(LocalDateTime.now());
        user.setActive(false);
        user.setEmail("deleted+" + user.getId() + "@deleted.local");
        user.setFullName("Deleted User");
        user.setAvatarUrl(null);
        user.setPhone(null);
        users.save(user);
        favorites.deleteAll(favorites.findByUserIdOrderByCreatedAtDesc(userId));
        refreshTokens.revokeAllByUserId(userId, LocalDateTime.now());
    }

    // ------------------------------------------------------------------ helpers

    private AppUser findActive(Long userId) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getDeletedAt() != null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        return user;
    }

    private String newRefreshToken() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String newResetToken() {
        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    // ------------------------------------------------------------------ result carrier

    public record AuthResult(String accessToken, String tokenType, Long userId, String email,
                             String fullName, String role, String refreshToken) {
    }
}