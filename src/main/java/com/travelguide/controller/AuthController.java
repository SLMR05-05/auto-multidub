package com.travelguide.controller;

import com.travelguide.dto.AuthDtos.*;
import com.travelguide.service.AuthService;
import com.travelguide.service.AuthService.AuthResult;
import com.travelguide.service.CurrentUserService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final String REFRESH_COOKIE = "refresh_token";

    private final AuthService service;
    private final CurrentUserService currentUser;

    public AuthController(AuthService service, CurrentUserService currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request,
                                                 HttpServletRequest httpRequest,
                                                 HttpServletResponse response) {
        AuthResult result = service.register(request, deviceId(httpRequest), httpRequest.getHeader("User-Agent"));
        setRefreshCookie(response, result.refreshToken(), httpRequest.isSecure());
        return ResponseEntity.ok(new AuthResponse(result.accessToken(), result.tokenType(),
                result.userId(), result.email(), result.fullName(), result.role()));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                             HttpServletRequest httpRequest,
                                             HttpServletResponse response) {
        AuthResult result = service.login(request, deviceId(httpRequest), httpRequest.getHeader("User-Agent"));
        setRefreshCookie(response, result.refreshToken(), httpRequest.isSecure());
        return ResponseEntity.ok(new AuthResponse(result.accessToken(), result.tokenType(),
                result.userId(), result.email(), result.fullName(), result.role()));
    }

    @PostMapping("/refresh")
    public ResponseEntity<RefreshResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        String raw = readRefreshCookie(request);
        AuthResult result = service.refresh(raw, deviceId(request), request.getHeader("User-Agent"));
        setRefreshCookie(response, result.refreshToken(), request.isSecure());
        return ResponseEntity.ok(new RefreshResponse(result.accessToken(), result.tokenType()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        service.logout(readRefreshCookie(request));
        clearRefreshCookie(response, request.isSecure());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout-all")
    public ResponseEntity<Void> logoutAll(HttpServletResponse response) {
        service.logoutAll(currentUser.get().getId());
        clearRefreshCookie(response, false);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        service.requestPasswordReset(request.email());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        service.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/oauth2/google")
    public ResponseEntity<AuthResponse> google(@Valid @RequestBody OAuthRequest request,
                                              HttpServletRequest httpRequest,
                                              HttpServletResponse response) {
        // Minimal Google ID token verification via Google's tokeninfo endpoint.
        AuthResult result = service.loginWithGoogle(request.idToken(), request.deviceId(), httpRequest.getHeader("User-Agent"));
        setRefreshCookie(response, result.refreshToken(), httpRequest.isSecure());
        return ResponseEntity.ok(new AuthResponse(result.accessToken(), result.tokenType(),
                result.userId(), result.email(), result.fullName(), result.role()));
    }

    @PostMapping("/oauth2/apple")
    public ResponseEntity<AuthResponse> apple(@Valid @RequestBody OAuthRequest request,
                                             HttpServletRequest httpRequest,
                                             HttpServletResponse response) {
        AuthResult result = service.loginWithApple(request.idToken(), request.deviceId(), httpRequest.getHeader("User-Agent"));
        setRefreshCookie(response, result.refreshToken(), httpRequest.isSecure());
        return ResponseEntity.ok(new AuthResponse(result.accessToken(), result.tokenType(),
                result.userId(), result.email(), result.fullName(), result.role()));
    }

    @PostMapping("/oauth2/facebook")
    public ResponseEntity<AuthResponse> facebook(@Valid @RequestBody FacebookOAuthRequest request,
                                                HttpServletRequest httpRequest,
                                                HttpServletResponse response) {
        AuthResult result = service.loginWithFacebook(request.accessToken(), request.deviceId(), httpRequest.getHeader("User-Agent"));
        setRefreshCookie(response, result.refreshToken(), httpRequest.isSecure());
        return ResponseEntity.ok(new AuthResponse(result.accessToken(), result.tokenType(),
                result.userId(), result.email(), result.fullName(), result.role()));
    }

    private String deviceId(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie c : cookies) {
                if ("device_id".equals(c.getName())) return c.getValue();
            }
        }
        String header = request.getHeader("X-Device-Id");
        return header == null || header.isBlank() ? null : header.trim();
    }

    private String readRefreshCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (REFRESH_COOKIE.equals(c.getName())) return c.getValue();
        }
        return null;
    }

    private void setRefreshCookie(HttpServletResponse response, String value, boolean secure) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/")
                .maxAge(30L * 24 * 60 * 60)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response, boolean secure) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}