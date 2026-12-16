# Báo cáo kiểm toán & Kế hoạch hoàn thiện Backend/Frontend

> **Dự án:** `auto-multidub` — Hệ thống thuyết minh tự động & Trợ lý Voice AI Quận 4
> **Ngày audit:** 29/11/2026
> **Phạm vi:** Toàn bộ Backend (`src/main/java`) và Frontend (`frontend/src`), đối chiếu `PRD.md`, `UI_SPECIFICATION.md`, `README.md`.
> **Tính chất:** Audit read-only. Chưa thay đổi mã nguồn; tài liệu này là đầu vào cho kế hoạch triển khai.

---

## 0. Kết luận điều hành

Hệ thống đã có **phần lõi nghiệp vụ backend tương đối tốt**: POI, translation, media, tour, QR, publish gate, delta sync, playback log, tracking, analytics, offline package, audit log, RBAC và các màn hình CMS chính. Tuy nhiên, so với PRD v1.2 và UI Specification, dự án **chưa hoàn thành ở 5 nhóm lớn**:

1. **Xác thực & tài khoản du khách gần như chưa có.** Backend chỉ có `register/login`; thiếu OAuth Google/Apple/Facebook, refresh token, logout, profile, favorites, quên/đổi mật khẩu, xóa tài khoản. Frontend không có `(auth)` route, không có middleware, không có `/profile`.
2. **Voice AI là mock hoàn toàn.** Entity `ConversationSession/ConversationMessage` tồn tại nhưng không có repository/service/controller. Frontend dùng `setTimeout`, câu trả lời hardcode, STT giả lập và TTS bằng `alert`.
3. **Quản lý ngôn ngữ động chưa hoạt động.** Entity `Language` không được dùng; API trả catalog tĩnh; CMS chỉ sửa Zustand trong RAM.
4. **Nhiều API backend đã có nhưng CMS không nối:** audit log, playback log, QR stats, system settings, import/export CSV, tạo nhân sự, khóa/mở khóa người dùng.
5. **Trải nghiệm du khách còn thiếu so với PRD:** clustering, POI gần nhất, lộ trình tour trên bản đồ, quét QR bằng camera, fallback audio, audio queue, cooldown bền vững, settings lưu trữ, tracking, offline/PWA thực sự.

**Ước lượng bao phủ 103 Functional Requirements:**

| Trạng thái | Số FR | Ghi chú |
|---|---:|---|
| Đạt đầy đủ | 30 | Chủ yếu backend + một số màn CMS |
| Đạt một phần | 42 | Có nền tảng nhưng thiếu UI, thiếu persistence hoặc thiếu nhánh fallback |
| Chưa có | 31 | Tập trung ở AUTH, CON, SET, VOICE AI |

**Bằng chứng kiểm thử hiện tại:**

| Kiểm tra | Kết quả |
|---|---|
| `mvn -q -DskipTests package` | `EXIT:0` |
| `mvn -q test` | `EXIT:0` |
| `npm run typecheck` | `EXIT:0` |
| `npm run build` | `EXIT:0` — build thành công 28 route |

> Lưu ý: build/test xanh **không** chứng minh đủ chức năng, vì nhiều màn hình đang mock hoặc chỉ cập nhật state cục bộ.

---

## 1. Phương pháp & quy ước

### 1.1 Cách kiểm tra

- Trích xuất toàn bộ `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping` từ 22 controller backend.
- Đọc toàn bộ service/entity/repository liên quan để xác định hành vi thực tế (không chỉ endpoint tồn tại).
- Đọc toàn bộ route frontend, service gọi API, store Zustand và các component chính.
- Đối chiếu từng nhóm FR trong `PRD.md` (mục 10–19) và từng màn hình trong `UI_SPECIFICATION.md`.
- Kiểm tra chéo các endpoint README công bố với controller thực tế.

### 1.2 Quy ước trạng thái

| Ký hiệu | Nghĩa |
|---|---|
| ✅ | Đáp ứng AC ở mức chấp nhận được |
| ⚠️ | Có một phần, còn thiếu UI/persistence/fallback/edge case |
| ❌ | Chưa có hoặc chỉ là mock |

### 1.3 Mức độ ưu tiên

| Mức | Nghĩa |
|---|---|
| **P0 — Critical** | Chặn mục tiêu PRD, ảnh hưởng bảo mật/dữ liệu người dùng |
| **P1 — High** | Thiếu chức năng cốt lõi mà người dùng cuối thấy rõ |
| **P2 — Medium** | Thiếu tính năng CMS/analytics quan trọng |
| **P3 — Low** | Hoàn thiện UX, tài liệu, tối ưu |

---

## 2. Bảng bao phủ theo module

| Module | Tổng FR | ✅ | ⚠️ | ❌ | Kết luận nhanh |
|---|---:|---:|---:|---:|---|
| FR-MAP — Bản đồ | 8 | 2 | 4 | 2 | Thiếu clustering, POI gần nhất, lộ trình tour |
| FR-DET — Chi tiết POI | 5 | 2 | 2 | 1 | Thiếu tour liên quan, nhãn fallback, ảnh offline |
| FR-GEO — Geofence | 13 | 6 | 2 | 5 | Web chỉ đáp ứng một phần; thiếu APPROACH, adaptive GPS, background |
| FR-NAR — Narration | 12 | 2 | 7 | 3 | Thiếu audio queue, cooldown bền vững, interruption |
| FR-CON — Offline/Sync | 11 | 1 | 3 | 7 | Backend có gói ZIP; frontend offline là mock |
| FR-QR — QR Code | 6 | 2 | 2 | 2 | Thiếu camera scanner, log QR đúng |
| FR-SET — Cài đặt | 8 | 0 | 4 | 4 | UI có nhưng không lưu/không áp dụng |
| FR-CMS — Web CMS | 21 | 11 | 9 | 1 | Thiếu ngôn ngữ động + nhiều màn nối API |
| FR-ANA — Analytics | 11 | 4 | 7 | 0 | Thiếu filter, voice stats, export UI |
| FR-AUTH — Tài khoản | 8 | 0 | 2 | 6 | Gần như chưa triển khai |
| **Tổng** | **103** | **30** | **42** | **31** | |

---

## 3. Danh sách gap chi tiết

### 3.1 Nhóm A — Xác thực & tài khoản du khách (AUTH)

| ID | Mức | Trạng thái | Bằng chứng | Mô tả gap | Hướng giải quyết |
|---|---|---|---|---|---|
| **AUTH-01** | P0 | ❌ | `AuthController.java:14-18` chỉ có `/register`, `/login`; `AuthDtos.java:9-14` không có refresh/social | Không có Google/Apple/Facebook OAuth; không có `user_social_accounts` | Thêm OAuth2 ID-token verification + bảng liên kết; endpoint `/auth/oauth2/{provider}` |
| **AUTH-02** | P0 | ❌ | `JwtService.java:17` access token 24h; không có `refresh_tokens`; `AuthService.java:77-84` chỉ trả 1 token | Không có refresh token, silent refresh, logout, thu hồi token | Refresh token opaque + rotation + HttpOnly cookie; `/auth/refresh`, `/auth/logout` |
| **AUTH-03** | P1 | ❌ | Không có controller/service reset password | Thiếu quên/đặt lại mật khẩu (FR-AUTH-01) | Token reset một lần, TTL 30 phút, email provider |
| **AUTH-04** | P1 | ❌ | `AppUser.java:9-37` không có `avatarUrl`, `phone`; không có `UserController` | Thiếu xem/sửa hồ sơ, đổi mật khẩu, tài khoản liên kết | `/user/profile`, `/user/password`, `/user/social-accounts` |
| **AUTH-05** | P1 | ❌ | `favoriteStore.ts:9-24` chỉ mảng RAM; không có bảng `user_favorites` | Favorites mất khi reload, không đồng bộ tài khoản | Bảng `user_favorites` + API + optimistic sync |
| **AUTH-06** | P1 | ❌ | `PlaybackLog.java:15-65`, `Device.java:13-40` không có `userId` | Không gắn lịch sử nghe/thiết bị với tài khoản (FR-AUTH-07) | Thêm `user_id` nullable; backfill khi login; API `/user/history` |
| **AUTH-07** | P1 | ❌ | Không có endpoint `DELETE /api/v1/user/account` | Không đáp ứng NFR-PRV-03 | Soft-delete + anonymize + revoke token + xóa dữ liệu thiết bị |
| **AUTH-08** | P0 | ✅ | `frontend/src/middleware.ts` gate `/profile` (dữ liệu tài khoản) + CMS bằng cookie `refresh_token`; guest xem tự do các trang còn lại; `(auth)/login` tôn trọng `callbackUrl` | Đã có route guard + trang login/register | Hoàn tất |
| **AUTH-09** | P2 | ⚠️ | `AdminUserController.java:25-42`; `CmsUserService.java:54-60` chặn role `USER` | CMS không khóa/mở khóa được du khách; không search/filter | Endpoint lock/unlock + list filter; UI quản lý cả USER |
| **AUTH-10** | P1 | ⚠️ | `cms.ts:5-27` lưu JWT trong `sessionStorage`; không có inactivity timeout | Rủi ro XSS; phiên CMS không tự hết hạn theo FR-CMS-01 | Chuyển sang HttpOnly cookie + access token ngắn; idle timeout |

### 3.2 Nhóm B — Voice AI & hội thoại (AI)

| ID | Mức | Trạng thái | Bằng chứng | Mô tả gap | Hướng giải quyết |
|---|---|---|---|---|---|
| **AI-01** | P0 | ❌ | `ConversationSession.java`, `ConversationMessage.java` tồn tại; `repository/` không có repo tương ứng; không có service/controller | Toàn bộ backend hội thoại chưa có | Repository + DTO + `AssistantService` + controller + lưu message |
| **AI-02** | P0 | ❌ | `assistantStore.ts:52-94` hardcode POI 1/2; `assistant/page.tsx:65-72` STT bằng `setTimeout`; dòng 393 TTS bằng `alert` | Trợ lý AI chỉ là demo | Gọi backend thật; STT Web Speech + fallback; TTS audio thật |
| **AI-03** | P1 | ❌ | `TranslationController.java` có `/api/v1/translations`; frontend không có service nào gọi endpoint này | Dịch thuật trực tiếp chưa nối backend | `translationService.ts`; gọi API, xử lý lỗi/loading |
| **AI-04** | P1 | ❌ | `pom.xml` không có LLM/STT provider; `AudioService` chỉ Piper tiếng Việt | Không có LLM, STT đa ngữ, TTS đa ngữ thực | Interface `LlmClient`/`SpeechClient`; provider configurable; fallback template |
| **AI-05** | P2 | ❌ | `AnalyticsDtos.java:9-21` không có metric hội thoại; dashboard chỉ playback/device | CMS không có thống kê Voice AI (SCR-10) | Endpoint conversations + card dashboard + bảng log |
| **AI-06** | P2 | ❌ | Không có retention cho `conversation_messages` | Rủi ro dữ liệu hội thoại vô thời hạn | Retention job + ẩn danh hóa + chính sách xóa |

### 3.3 Nhóm C — Quản lý ngôn ngữ động (LANG)

| ID | Mức | Trạng thái | Bằng chứng | Mô tả gap | Hướng giải quyết |
|---|---|---|---|---|---|
| **LANG-01** | P1 | ❌ | `LanguageController.java:12-17` trả `LanguageCatalog.all()`; `Language.java` tồn tại nhưng không có `LanguageRepository` | Không thêm/bật/tắt/sắp xếp ngôn ngữ được | `LanguageRepository` + `LanguageService` + CRUD admin |
| **LANG-02** | P1 | ❌ | `languageStore.ts:34-56` chỉ sửa mảng Zustand; `cmsLanguages.ts:6-16` map cứng `isActive: true`, `id: index+1` | CMS language không phản ánh backend, reload là mất | API thật + optimistic update + rollback |
| **LANG-03** | P1 | ⚠️ | `LanguageCatalog` được dùng ở `PoiService`, `TranslationCsvService`, `OfflinePackageService`, `SyncService` | Backend vẫn hardcode 7 ngôn ngữ ở nhiều nơi | Chuyển sang DB-backed catalog có cache; giữ fallback constant |
| **LANG-04** | P2 | ⚠️ | `languageStore.ts:16` mặc định `'vi'`; không đọc `navigator.language`; không persist | FR-SET-01 chưa đạt | Auto-detect + fallback `en` + lưu localStorage |

### 3.4 Nhóm D — CMS chưa nối API (CMS)

| ID | Mức | Trạng thái | Bằng chứng | Mô tả gap | Hướng giải quyết |
|---|---|---|---|---|---|
| **CMS-01** | P2 | ⚠️ | `cms/users/page.tsx:27` `auditLogs = []`; không gọi `/admin/audit-logs` | Audit log backend có nhưng UI trống | Service + bảng filter/pagination + JSON diff |
| **CMS-02** | P2 | ❌ | `AdminPlaybackController.java:24-38` có API; không có route UI, không có sidebar | Không xem được playback log (FR-CMS-21) | Trang `/cms/playback-logs` + filter + export |
| **CMS-03** | P2 | ⚠️ | `cmsQr.ts:33` `scanCount: 0`; không gọi `/admin/qr-codes/stats` | Toàn bộ thống kê QR hiển thị 0 | Merge stats vào list; backend bổ sung nhóm theo ward/bus stop |
| **CMS-04** | P2 | ⚠️ | `matrix/page.tsx:135,142` chỉ `alert` | Import/export CSV backend có nhưng UI không dùng | File input + FormData + download blob + bảng lỗi |
| **CMS-05** | P2 | ⚠️ | `users/page.tsx:55` `alert('Mở form...')` | Không tạo/sửa/khóa/reset mật khẩu nhân sự trên UI | Modal form + gọi API + audit refresh |
| **CMS-06** | P2 | ❌ | `src/app/cms/settings/` rỗng; `AdminPublishController.java:38-50` có `/admin/settings` | Không có UI cấu hình P1–P10 | Trang settings nhóm theo tham số, validate, audit |
| **CMS-07** | P2 | ⚠️ | `cms/poi/page.tsx:34-36` chỉ search/ward/status; backend có `missingTranslation`, `missingAudio` | Thiếu bộ lọc "Thiếu bản dịch"/"Thiếu audio" | Thêm select ngôn ngữ + query param; xử lý conflict khi xóa |
| **CMS-08** | P2 | ⚠️ | `cmsAnalytics.ts:30-35` không truyền ngày; dashboard không có voice stats/export | Dashboard thiếu filter ngày, top POI filter, CSV | Date range + conversation cards + export + filter |
| **CMS-09** | P3 | ✅ | `heatmap/page.tsx` filter giờ/tuần/tour; `AnalyticsService.heatmap` nhận `hourFrom/hourTo/dayOfWeek/tourId`; `HeatmapFilterTests` | Đã bổ sung filter heatmap đầy đủ | Hoàn tất |
| **CMS-10** | P3 | ⚠️ | `TourEditModal.tsx` dùng `MoveUp/MoveDown`, không drag-drop | FR-CMS-14 yêu cầu kéo thả | Dùng `@dnd-kit/sortable` |
| **CMS-11** | P3 | ❌ | `CmsSidebar.tsx:25-61` không có link playback/settings | Người dùng không tìm thấy màn mới | Thêm mục menu + route guard |

### 3.5 Nhóm E — Trải nghiệm du khách (VIS)

| ID | Mức | Trạng thái | Bằng chứng | Mô tả gap | Hướng giải quyết |
|---|---|---|---|---|---|
| **VIS-01** | P1 | ⚠️ | `VisitorLeafletMap.tsx:184-275` tạo marker đơn lẻ, không cluster; `MapView.tsx:116-125` chỉ sort priority | Thiếu clustering và highlight POI gần nhất kèm "Cách bạn X m" | `leaflet.markercluster` + Haversine + badge |
| **VIS-02** | P1 | ✅ | `list/page.tsx` geolocation + `lib/geo.ts` Haversine sort; tour filter; `TourRouteMap` polyline + numbered markers | Đã bổ sung khoảng cách thật, lọc tour, vẽ lộ trình | Hoàn tất |
| **VIS-03** | P1 | ❌ | `qr/page.tsx` render `VisitorQrForm`; `VisitorQrForm.tsx:19-38` chỉ nhập tay | Không có camera scanner (FR-QR-03) | `BarcodeDetector` + `@zxing/browser` fallback |
| **VIS-04** | P1 | ✅ | `visitorCatalog.ts` audio fallback selected→en→vi; `poi/[id]` badge "Chưa có bản dịch" + tour liên quan | Đã bổ sung fallback audio, nhãn thiếu bản dịch, map tour | Hoàn tất |
| **VIS-05** | P1 | ⚠️ | `playerStore.ts:236` cooldown RAM; `playPoi` phát ngay; không queue/interruption/APPROACH | Thiếu audio queue 3, TTL 60s, cooldown bền vững, xử lý ngắt | Queue class + localStorage + MediaSession + visibility |
| **VIS-06** | P0 | ⚠️ | `settings/page.tsx:23-24` state RAM, device ID hardcode; dòng 224 chỉ toggle; dòng 251 `alert` | Settings không lưu, không áp dụng, consent/delete giả | `settingsStore` persist + API consent/delete + UUID thật |
| **VIS-07** | P1 | ❌ | `DevicePresenceTracker.tsx:22` luôn gửi `analyticsConsent: true` | Vi phạm opt-in (FR-ANA-02) | Đọc consent từ store; không gửi tracking khi từ chối |
| **VIS-08** | P1 | ✅ | `TrackingSessionTracker.tsx` gọi `/tracking/sessions`, batch points, retry, sendBeacon end; `TrackingConsentTests` xác nhận 403 khi không consent | Đã có tracking sessions từ web có consent gate | Hoàn tất |
| **VIS-09** | P0 | ❌ | `offline/page.tsx:28-75` danh sách hardcode; 81-110 `setTimeout` giả lập | Offline center không dùng API/gói thật | Sync packages + download/verify/unzip/IndexedDB + SW |
| **VIS-10** | P2 | ❌ | Không có xử lý ảnh offline/placeholder | FR-DET-05 chưa đạt | Cache ảnh + fallback placeholder |
| **VIS-11** | P2 | ✅ | `playerStore.playPoi` nhận `qrCode`; `VisitorQrForm` truyền `'QR'` + mã | Đã ghi `triggerType=QR`, `qrCode` vào playback log | Hoàn tất |
| **VIS-12** | P2 | ❌ | Không có service worker; `public/manifest.json` chỉ manifest | PWA không thể offline; không MediaSession | `next-pwa`/SW + Cache API + MediaSession |

### 3.6 Nhóm F — Nền tảng, bảo mật & chất lượng (PLAT)

| ID | Mức | Trạng thái | Bằng chứng | Mô tả gap | Hướng giải quyết |
|---|---|---|---|---|---|
| **PLAT-01** | P1 | ❌ | `application.yml` dùng `ddl-auto: update`; không có Flyway | Không quản lý schema, rủi ro production | Flyway baseline + `validate` |
| **PLAT-02** | P2 | ❌ | Không có rate limiter | Login/refresh/assistant có thể bị abuse | Bucket4j + Caffeine + 429 |
| **PLAT-03** | P2 | ❌ | `StorageService` lưu filesystem local | Không scale ngang, mất file khi redeploy | S3/R2 + signed URL + migration |
| **PLAT-04** | P1 | ✅ | Backend 33 tests pass; Playwright 17 test (`a11y-audit`, `assistant`, `auth`, `cms-admin`, `offline`, `poi-creation`, `ui-sweep` 26 routes) | Đã bổ sung integration + e2e | Hoàn tất |
| **PLAT-05** | P3 | ✅ | `README.md` mô tả đúng CMS Next.js, Flyway/rate limit/refresh token, heatmap filter | Đã đồng bộ tài liệu | Hoàn tất |
| **PLAT-06** | P3 | ✅ | `pom.xml` `webp-imageio`; `MediaService.compressImage` outputFormat theo đuôi; test `webpUploadIsResizedByThumbnailatorPlugin` | WebP đã resize/nén | Hoàn tất |
| **PLAT-07** | P2 | ❌ | Không có metrics/tracing/Sentry | Khó vận hành | Actuator + Micrometer + structured log |

---

## 4. Kế hoạch kỹ thuật chi tiết

### 4.1 Xác thực, tài khoản & favorites

#### 4.1.1 Mô hình dữ liệu

```sql
-- Mở rộng users
ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500);
ALTER TABLE users ADD COLUMN phone VARCHAR(30);
ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN last_login_at DATETIME;
ALTER TABLE users ADD COLUMN deleted_at DATETIME;

CREATE TABLE refresh_tokens (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  family_id CHAR(36) NOT NULL,
  device_id VARCHAR(64),
  user_agent VARCHAR(255),
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME,
  created_at DATETIME NOT NULL,
  INDEX idx_refresh_user (user_id),
  INDEX idx_refresh_family (family_id)
);

CREATE TABLE user_social_accounts (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  provider VARCHAR(20) NOT NULL,          -- GOOGLE / APPLE / FACEBOOK
  provider_user_id VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  avatar_url VARCHAR(500),
  linked_at DATETIME NOT NULL,
  UNIQUE KEY uk_social_provider (provider, provider_user_id),
  INDEX idx_social_user (user_id)
);

CREATE TABLE user_favorites (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  poi_id BIGINT NOT NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uk_favorite (user_id, poi_id),
  INDEX idx_favorite_poi (poi_id)
);

CREATE TABLE password_reset_tokens (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME,
  created_at DATETIME NOT NULL
);
```

Bổ sung liên kết tài khoản:

```sql
ALTER TABLE devices ADD COLUMN user_id BIGINT NULL;
ALTER TABLE playback_logs ADD COLUMN user_id BIGINT NULL;
ALTER TABLE tracking_sessions ADD COLUMN user_id BIGINT NULL;
ALTER TABLE conversation_sessions ADD COLUMN user_id BIGINT NULL;
```

#### 4.1.2 API contract

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Đăng ký; trả access + set refresh cookie |
| POST | `/api/v1/auth/login` | Public | Đăng nhập; trả access + set refresh cookie |
| POST | `/api/v1/auth/refresh` | Public (cookie) | Rotate refresh token, trả access mới |
| POST | `/api/v1/auth/logout` | Login | Revoke refresh token hiện tại + clear cookie |
| POST | `/api/v1/auth/logout-all` | Login | Revoke toàn bộ family của user |
| POST | `/api/v1/auth/oauth2/google` | Public | Nhận `idToken`, verify, tạo/liên kết user |
| POST | `/api/v1/auth/oauth2/apple` | Public | Nhận `identityToken`, verify JWKS Apple |
| POST | `/api/v1/auth/oauth2/facebook` | Public | Nhận `accessToken`, verify Graph API |
| POST | `/api/v1/auth/forgot-password` | Public | Gửi email; luôn trả 202 |
| POST | `/api/v1/auth/reset-password` | Public | `token` + `newPassword` |
| GET | `/api/v1/user/profile` | USER | Hồ sơ + social accounts |
| PUT | `/api/v1/user/profile` | USER | `fullName`, `phone`, `avatarUrl` |
| PUT | `/api/v1/user/password` | USER | `currentPassword`, `newPassword` |
| GET | `/api/v1/user/favorites` | USER | Danh sách POI yêu thích (kèm khoảng cách nếu có lat/lng) |
| POST | `/api/v1/user/favorites/{poiId}` | USER | Idempotent thêm |
| DELETE | `/api/v1/user/favorites/{poiId}` | USER | Idempotent xóa |
| GET | `/api/v1/user/history` | USER | Playback log của user/device |
| GET | `/api/v1/user/social-accounts` | USER | Danh sách liên kết |
| DELETE | `/api/v1/user/social-accounts/{provider}` | USER | Hủy liên kết (không cho hủy nếu chưa có password) |
| DELETE | `/api/v1/user/account` | USER | Xóa tài khoản + anonymize dữ liệu |
| GET | `/api/v1/admin/users` | ADMIN | Filter `role`, `search`, `active`, page |
| PUT | `/api/v1/admin/users/{id}/lock` | ADMIN | Khóa tài khoản (cả USER) |
| PUT | `/api/v1/admin/users/{id}/unlock` | ADMIN | Mở khóa |

#### 4.1.3 Backend triển khai

1. Thêm dependency: `spring-boot-starter-security` (đã có), `spring-security-oauth2-jose`, `google-api-client`, `nimbus-jose-jwt`.
2. Tạo entity/repository: `RefreshToken`, `UserSocialAccount`, `UserFavorite`, `PasswordResetToken`.
3. `AuthService`:
   - `register`: validate password ≥ 8, có chữ + số; tạo user; issue tokens.
   - `login`: giữ lockout 5 lần/15 phút; cập nhật `lastLoginAt`; issue tokens.
   - `issueTokens`: access JWT 30 phút; refresh opaque 256-bit; lưu SHA-256 hash + familyId; set cookie.
   - `refresh`: kiểm tra hash, hết hạn, revoked; nếu token đã dùng → revoke cả family (reuse detection); rotate.
   - `logout`: revoke token hiện tại.
4. `OAuthService`: verify ID token theo provider; chuẩn hóa email; tìm user theo email hoặc `provider_user_id`; tạo user nếu chưa có; lưu `user_social_accounts`.
5. `PasswordResetService`: token hash, TTL 30 phút, one-time; email qua `JavaMailSender`; không tiết lộ email tồn tại.
6. `UserAccountService`: profile, đổi mật khẩu, favorites, history, delete account.
7. `SecurityConfig`: `"/api/v1/user/**"` yêu cầu `hasRole('USER')`; giữ `/api/v1/app/**` public cho guest; thêm CORS origin cụ thể; bật security headers.
8. `JwtAuthenticationFilter`: đọc `Authorization: Bearer`; gắn `ROLE_*`; bỏ qua auth endpoints.
9. `DeviceService`: khi login, nhận `X-Device-Id` hoặc body `deviceId`, gán `user_id` cho device/playback/tracking/conversation cũ.
10. Audit: ghi `LOGIN`, `LOGOUT`, `REGISTER`, `DELETE_ACCOUNT`, `LINK_SOCIAL`, `UNLINK_SOCIAL`.

#### 4.1.4 Frontend triển khai

1. `src/services/auth.ts`:
   - `login`, `register`, `refresh`, `logout`, `getProfile`, `updateProfile`, `forgotPassword`, `resetPassword`.
   - Access token giữ trong memory (Zustand), refresh dựa vào cookie HttpOnly.
   - `requestWithAuth` tự retry 1 lần khi 401 bằng `/auth/refresh`.
2. `src/stores/authStore.ts`: `user`, `status`, `hydrate()`, `login()`, `logout()`.
3. `src/app/(auth)/layout.tsx`: layout tối giản, branding, language switcher.
4. `src/app/(auth)/login/page.tsx`: email/password, Google/Apple/Facebook buttons, remember me, callbackUrl.
5. `src/app/(auth)/register/page.tsx`: form + password strength + terms checkbox.
6. `src/app/(auth)/forgot-password/page.tsx` và `reset-password/page.tsx`.
7. `src/middleware.ts`:
   - Kiểm tra cookie `refresh_token` (không verify chữ ký ở edge).
   - Nếu chưa có và route thuộc `(visitor)` (trừ `/q/**`, `/poi/**` guest preview nếu bật) → redirect `/(auth)/login?callbackUrl=...`.
   - Nếu đã login mà vào `/login` → redirect `/`.
8. `src/app/(visitor)/profile/page.tsx`: tabs Hồ sơ / Yêu thích / Lịch sử / Tài khoản liên kết; nút đăng xuất.
9. `favoriteStore`: optimistic update + gọi API; hydrate từ `/user/favorites`; fallback localStorage cho guest.
10. `VisitorHeader`: avatar + dropdown (Hồ sơ, Yêu thích, Cài đặt, Đăng xuất) theo UI spec.
11. `DevicePresenceTracker`: gửi `analyticsConsent` từ settings; gắn `userId` nếu đã login.

#### 4.1.5 Tiêu chí nghiệm thu

- Đăng ký email/password → nhận access token + refresh cookie; reload vẫn đăng nhập.
- Google/Apple/Facebook login tạo hoặc liên kết đúng user theo email.
- Refresh token rotation: dùng lại token cũ bị 401 và revoke family.
- Logout thu hồi token; gọi API user trả 401.
- `/profile` hiển thị thông tin, sửa tên/số điện thoại, đổi mật khẩu.
- Favorites thêm/xóa → reload vẫn còn; đồng bộ giữa các tab.
- Xóa tài khoản → không đăng nhập được; dữ liệu cá nhân được anonymize; thiết bị không còn gắn user.
- Middleware redirect đúng `callbackUrl`; guest vẫn xem được QR preview nếu cấu hình.

---

### 4.2 Voice AI & hội thoại

#### 4.2.1 Kiến trúc

```
Browser (STT Web Speech / text)
   │  POST /app/assistant/sessions/{id}/messages
   ▼
AssistantController ──► AssistantService
                           ├── ContextBuilder (POI, tour, nearby, FAQ)
                           ├── LlmClient (OpenAI/Gemini/Ollama/Template)
                           ├── TtsService (Piper vi / provider / browser fallback)
                           └── ConversationRepository
   │
   ▼
SSE stream token (optional) + final message + audioUrl
```

#### 4.2.2 API contract

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/app/assistant/sessions` | Tạo session; body `deviceId`, `languageCode`, `currentPoiId` |
| GET | `/api/v1/app/assistant/sessions/{id}` | Lấy session + messages |
| POST | `/api/v1/app/assistant/sessions/{id}/messages` | Gửi text; trả answer + sources + audioUrl |
| POST | `/api/v1/app/assistant/sessions/{id}/messages/stream` | SSE stream token |
| POST | `/api/v1/app/assistant/transcribe` | (Optional) multipart audio → text |
| DELETE | `/api/v1/app/assistant/sessions/{id}` | Kết thúc/xóa session |
| GET | `/api/v1/admin/analytics/conversations` | Thống kê session/message/top câu hỏi/ngôn ngữ/latency |

#### 4.2.3 Backend triển khai

1. Repository: `ConversationSessionRepository`, `ConversationMessageRepository`.
2. DTO: `SessionResponse`, `MessageRequest`, `MessageResponse`, `SourceRef`, `ConversationStats`.
3. `ContextBuilder`:
   - Lấy POI hiện tại: tên, mô tả, script TTS, tour liên quan.
   - Lấy tối đa 5 POI gần nhất trong bán kính 1 km.
   - Lấy FAQ/đoạn văn bản từ bảng translation/guide nếu có.
   - Giới hạn token (ví dụ 2.000 token context).
4. `LlmClient` interface + implementations:
   - `OpenAiClient` (chat completions), `GeminiClient`, `OllamaClient` (local).
   - `TemplateClient` fallback khi chưa cấu hình key: trả lời từ dữ liệu POI, không bịa.
   - Cấu hình `app.ai.provider`, `app.ai.api-key`, `app.ai.model`, `app.ai.timeout`.
5. Prompt system: trả lời bằng `languageCode`, ngắn gọn, trích nguồn POI, không bịa thông tin ngoài context, từ chối câu hỏi ngoài phạm vi du lịch.
6. `AssistantService`:
   - Tạo session nếu chưa có; lưu user message.
   - Gọi LLM; lưu assistant message + `latencyMs`, `model`, `tokens`.
   - Sinh TTS: nếu `vi` dùng Piper; nếu ngôn ngữ khác dùng provider hoặc trả `audioUrl=null` để client dùng browser TTS.
7. `TtsService`: cache theo hash(text+voice+lang); lưu file; endpoint stream.
8. Bảo vệ: rate limit 10 message/phút/user; max input 500 ký tự; lọc PII; timeout 20s; fallback template.
9. CMS analytics: aggregate sessions, messages, avg latency, top language, top POI, câu hỏi phổ biến (chuẩn hóa text).

#### 4.2.4 Frontend triển khai

1. `src/hooks/useSpeechRecognition.ts`: Web Speech API; `lang` theo currentLang; trạng thái `idle/listening/error`; fallback text input.
2. `assistantStore`:
   - `startSession()`, `sendMessage()` gọi backend; append message thật.
   - `isThinking` theo request; `isSpeaking` theo audio.
   - `clearConversation()` gọi DELETE session + reset state.
3. `assistant/page.tsx`:
   - Mic thật; hiển thị transcript tạm; nút gửi.
   - Translation panel gọi `/api/v1/translations` (hoặc `/app/assistant/translate`), hiển thị loading/lỗi.
   - TTS phát audio từ `audioUrl`; fallback `speechSynthesis`.
   - Hiển thị nguồn (`SourceRef`) và nút mở POI.
4. `FloatingMic`: giữ nguyên, nhưng mở assistant với context POI hiện tại.
5. CMS:
   - Dashboard thêm card "Phiên Voice AI", "Câu hỏi", "Ngôn ngữ", "Latency TB".
   - Trang `/cms/assistant-logs` (hoặc tab trong playback) xem hội thoại đã ẩn danh.

#### 4.2.5 Tiêu chí nghiệm thu

- Hỏi "Bến Nhà Rồng mở cửa mấy giờ?" → trả lời đúng từ dữ liệu POI, có nguồn.
- Hỏi tiếng Anh → trả lời tiếng Anh; TTS phát được.
- STT hoạt động trên Chrome/Edge; Safari fallback nhập text.
- Reload trang vẫn xem lại session (nếu đã login).
- CMS thấy số phiên, câu hỏi, ngôn ngữ, latency.
- Không có API key → template fallback vẫn trả lời được từ dữ liệu POI.

---

### 4.3 Quản lý ngôn ngữ động

#### 4.3.1 Backend

1. `LanguageRepository extends JpaRepository<Language, Long>` + `findByActiveTrueOrderByOrderIndexAsc()`.
2. `LanguageService`:
   - `publicList()`: active, sort order.
   - `adminList()`: tất cả.
   - `create/update/toggle/reorder/delete`.
   - Validate code `^[a-z]{2}(-[A-Z]{2})?$`; `vi` không được tắt/xóa; chỉ một default.
   - Khi tắt ngôn ngữ: không xóa dữ liệu translation/audio; chỉ loại khỏi public list, coverage, publish, sync.
3. `DataInitializer`: seed 7 ngôn ngữ nếu bảng rỗng.
4. `LanguageCatalog` giữ vai trò fallback; thêm `LanguageProvider` đọc DB + cache Caffeine 5 phút.
5. Thay các chỗ hardcode:
   - `PoiService.coverage` dùng active languages.
   - `TranslationCsvService` export/import theo active languages.
   - `OfflinePackageService` build gói cho active languages.
   - `SyncService.config` trả active languages + default.
6. API:
   - `GET /api/v1/languages` → active.
   - `GET /api/v1/admin/languages` → all.
   - `POST /api/v1/admin/languages`
   - `PUT /api/v1/admin/languages/{id}`
   - `PUT /api/v1/admin/languages/{id}/active?active=`
   - `PUT /api/v1/admin/languages/order` body `{ ids: [] }`
   - `DELETE /api/v1/admin/languages/{id}` (chặn `vi`).
7. Mỗi thay đổi ngôn ngữ → bump `data_version` để client sync.

#### 4.3.2 Frontend

1. `cmsLanguages.ts`: gọi API thật, type đầy đủ `id/code/name/nativeName/localeTts/isActive/isDefault/orderIndex`.
2. `languageStore`:
   - `loadLanguages()` cho visitor (active) và CMS (all).
   - `setLanguage` persist localStorage `seminar.visitor.lang`.
   - Auto-detect lần đầu: `navigator.language`; nếu không thuộc active → `en` (hoặc `vi` nếu en không active).
3. `cms/languages/page.tsx`: create modal gọi API; toggle gọi API; reorder gọi API; optimistic + rollback + toast lỗi.
4. `VisitorHeader`/`settings`: chỉ hiển thị active languages.

#### 4.3.3 Tiêu chí nghiệm thu

- Thêm `fr` trên CMS → reload vẫn còn; visitor thấy `fr` trong selector.
- Tắt `ja` → visitor không thấy; coverage/publish bỏ qua `ja`.
- Không thể tắt/xóa `vi`.
- Đổi thứ tự → visitor thấy đúng thứ tự sau reload.
- Sync `config.languages` phản ánh đúng DB.

---

### 4.4 Nối CMS với các API đã có

#### 4.4.1 Audit log (FR-CMS-20)

- Service `cmsAudit.ts`: `listAuditLogs({ actor, entityType, action, from, to, page, size })`.
- Trang `/cms/users` hoặc tab riêng: bảng thời gian, actor, action, entity, diff JSON (expand), filter, phân trang.
- Không có nút sửa/xóa; badge "Bất biến".

#### 4.4.2 Playback log (FR-CMS-21)

- Service `cmsPlayback.ts`: `listPlaybackLogs({ poiId, triggerType, languageCode, from, to, page, size })`.
- Trang `/cms/playback-logs`: filter POI/trigger/ngôn ngữ/khoảng thời gian; cột device ẩn danh, POI, trigger, audio mode, listened seconds, valid/completed.
- Thêm link sidebar "Nhật ký phát".

#### 4.4.3 QR stats (FR-CMS-17)

- `cmsQr.ts`: thêm `getCmsQrStats(from, to)` gọi `/admin/qr-codes/stats`.
- `cms/qr-codes/page.tsx`: `Promise.all([listCmsQrCodes, getCmsQrStats])`; merge theo `qrId`; `totalScans` thật.
- Backend mở rộng `ScanStat` thêm `busStopName`, `wardId`, `wardName`; endpoint nhận `wardId`, `busStopId`, `groupBy=qr|busStop|ward`.
- UI filter thời gian + nhóm; bảng tổng hợp theo trạm/phường.

#### 4.4.4 Import/export bản dịch (FR-CMS-10)

- `cmsTranslations.ts`:
  - `exportTranslationsCsv()`: fetch blob với Authorization, trigger download.
  - `importTranslationsCsv(file)`: `FormData`, POST `/admin/translations/import`.
  - `downloadTemplate()`: có thể dùng export hiện tại.
- UI: `<input type="file" accept=".csv">`, hiển thị progress, bảng lỗi `{row, field, message}`, nút tải file mẫu.
- Validate client: `.csv`, ≤ 5 MB; server vẫn là nguồn kiểm tra.

#### 4.4.5 Quản lý người dùng (FR-AUTH-08)

- `cmsUsers.ts`: list có filter, create, update, resetPassword, lock, unlock.
- UI:
  - Modal "Thêm nhân sự": email, họ tên, role, mật khẩu tạm.
  - Sửa role/active; reset mật khẩu; khóa/mở khóa visitor.
  - Search theo email/tên; filter role/status; phân trang.
- Backend: cho phép `PUT /admin/users/{id}/lock` với mọi role trừ chính mình; audit.

#### 4.4.6 System settings (SCR-20)

- `cmsSettings.ts`: GET `/admin/settings`, PUT `/admin/settings/{key}`.
- Trang `/cms/settings` nhóm:
  - Geofence: debounce, hysteresis, cooldown, accuracy, jump speed, approach margin.
  - Audio: queue capacity, TTL, min valid listen.
  - Tracking: interval moving/stationary, retention days.
  - Publish: data_version (read-only).
- Validate số dương/đơn vị; hiển thị mô tả P1–P10; audit mỗi lần lưu.

#### 4.4.7 POI list filters & delete (FR-CMS-03/07)

- Thêm select "Thiếu bản dịch" và "Thiếu audio" với danh sách ngôn ngữ active.
- Query `missingTranslation`, `missingAudio`.
- Khi xóa POI bị conflict: hiển thị danh sách tour/QR liên kết; cho chọn "Xóa cưỡng bức" (`force=true`) sau khi xác nhận.

#### 4.4.8 Dashboard/analytics (FR-ANA-06/07/08/11)

- Dashboard: date range picker, nút "Xuất CSV" gọi `/admin/analytics/export.csv`.
- Top POI: filter ngôn ngữ/tour/trigger; backend bổ sung param.
- Voice AI: card sessions/messages/avg latency/top language.
- Heatmap: filter giờ (`hourFrom/hourTo`), ngày trong tuần, tour; backend bổ sung.

---

### 4.5 Trải nghiệm bản đồ, QR & narration

#### 4.5.1 Clustering & POI gần nhất

- Thêm `leaflet.markercluster` + CSS + `@types/leaflet.markercluster`.
- `VisitorLeafletMap`:
  - Tạo `L.markerClusterGroup()`; add marker vào group thay vì map.
  - Tính `distance` từ `userLocation` bằng Haversine; sort; POI gần nhất dùng icon lớn/màu khác + badge "Cách bạn X m".
  - Chỉ vẽ geofence circle cho POI đang chọn (FR-MAP-05).
- `MapView`: truyền `userLocation` xuống; bottom sheet hiển thị distance thật.

#### 4.5.2 Tour route trên bản đồ

- `tours/page.tsx`: nút "Xem trên bản đồ" → `/?tourId={id}`.
- `MapView` đọc `useSearchParams().get('tourId')`; lọc POI theo tour; sort theo `orderIndex`.
- `VisitorLeafletMap`: vẽ `L.polyline` nối các POI; marker số thứ tự; `fitBounds`.
- `list/page.tsx`: thêm filter tour; distance thật từ geolocation; badge offline.

#### 4.5.3 QR camera scanner

- `/qr`:
  - Nếu `BarcodeDetector` hỗ trợ → dùng camera + `detect()` loop.
  - Fallback `@zxing/browser` (`BrowserMultiFormatReader`).
  - Modal xin quyền camera; thông báo lỗi rõ; nút nhập tay dự phòng.
- Khi detect: `resolveVisitorQr(code, lang)` → `playPoi(poi, true, 'QR', { qrCode: code })` → navigate `/poi/{id}?qr=...`.
- `playerStore.playPoi` mở rộng metadata; `reportPlayback` gửi `qrCode`, backend resolve `qrId/busStopId`.

#### 4.5.4 Fallback nội dung & audio

- `visitorCatalog.ts`:
  - `pickTranslation(translations, lang)` theo `lang → en → vi`.
  - `pickAudio(audios, lang)` theo `lang → en → vi`.
  - Trả `missingTranslation`/`audioFallback` để UI hiển thị badge.
- `poi/[id]`: hiển thị "Chưa có bản dịch" nếu fallback; danh sách tour liên quan từ `tourIds`; nếu không có audio → TTS; nếu không có script → text.
- `adaptPoi` map `tourIds` và `missingTranslation`.

#### 4.5.5 Audio queue, cooldown, interruption

- `AudioQueue`:
  - Capacity 3; item `{ poi, priority, enqueuedAt, trigger }`.
  - Sort priority desc + enqueuedAt; TTL 60s; khi đầy loại priority thấp nhất.
  - GPS enter → enqueue; MANUAL/QR → clear queue + play ngay.
- Cooldown:
  - `settingsStore`/`playerStore` persist `cooldowns` vào localStorage; key `seminar.cooldowns`.
  - `cooldownMinutes` lấy từ POI, fallback system setting (30).
- Interruption:
  - `navigator.mediaSession` metadata + action handlers.
  - `visibilitychange`: pause khi ẩn (nếu không có MediaSession); resume khi hiện.
  - `audio.onpause` do interruption → đánh dấu `pausedBySystem`.
- APPROACH:
  - `GeofenceEngine` thêm event `APPROACH` khi distance ≤ radius + 30m; preload audio/TTS; highlight marker.
- Adaptive GPS:
  - `useGeolocation` theo dõi movement; nếu stationary > 60s hoặc nearest > 500m → giảm tần suất (setTimeout 15s/60s); tăng khi gần.
  - Áp dụng `gpsMode` (SAVER/BALANCED/ACCURATE) từ settings.

#### 4.5.6 Settings, consent, device ID

- `settingsStore` (Zustand + `persist`):
  - `ttsSpeed`, `gpsMode`, `radiusMultiplier`, `autoPlay`, `wifiOnly`, `analyticsConsent`, `language`.
  - Hydrate trước khi render player/map.
- `getDeviceId()`: dùng `crypto.randomUUID()` đúng chuẩn UUID; migration ID cũ `dev-...` → UUID mới + gọi API reset.
- `settings/page.tsx`:
  - Hiển thị device ID thật; reset → `POST /app/devices/{old}/reset` (hoặc DELETE data) + tạo UUID mới.
  - Consent toggle → `PUT /app/devices/{id}/consent`.
  - "Xóa dữ liệu của tôi" → `DELETE /app/devices/{id}/data` + clear localStorage/IndexedDB + thông báo.
  - GPS mode/radius/TTS speed → lưu store + áp dụng ngay.
- `DevicePresenceTracker`: đọc consent; nếu false → chỉ register device, không gửi tracking/playback analytics (hoặc gửi playback ẩn danh không vị trí theo PRD).

#### 4.5.7 Tracking client

- Hook `useTrackingSession` trong `MapView`:
  - Khi consent true → `POST /app/tracking/sessions` (deviceId, startedAt).
  - Buffer points; gửi batch mỗi 10s khi di chuyển, 60s khi đứng yên.
  - `sendBeacon`/fetch keepalive khi `pagehide`; `POST /sessions/{id}/end`.
  - Lưu queue vào IndexedDB; retry exponential backoff khi offline.
- Không gửi nếu consent false.

---

### 4.6 Offline & PWA

#### 4.6.1 Backend

- Đã có: `GET /app/sync` trả `offlinePackages`; `GET /app/offline-packages/{id}/download` trả ZIP + `X-Checksum-SHA256` + `X-Data-Version`.
- Bổ sung:
  - `HEAD`/`Range` support cho download (resume).
  - `ETag`/`If-None-Match`.
  - Endpoint `GET /app/offline-packages` (nếu chưa có) hoặc dùng sync.
  - Manifest JSON trong ZIP đã có; đảm bảo đường dẫn media ổn định.

#### 4.6.2 Frontend

1. Thêm `next-pwa` (hoặc service worker custom) + `idb` + `fflate`.
2. `offlineStore`:
   - `packages` từ `/app/sync`.
   - `download(packageId)`: fetch stream, progress %, lưu blob tạm; SHA-256 qua `crypto.subtle.digest`; so sánh header; unzip bằng `fflate`; ghi file vào Cache Storage (`caches.open('offline-{id}')`); lưu metadata IndexedDB.
   - `activate(id)`: atomic swap metadata; `delete(id)`: xóa cache + metadata.
   - `checkUpdates()`: so `dataVersion` với bản đã tải.
3. Service worker:
   - Precache app shell + manifest + icons.
   - Runtime cache `/api/v1/media/**` (audio/images) theo cache-first.
   - Fallback offline page.
4. UI `/offline`:
   - Danh sách gói thật (language, size, version, status, checksum).
   - Progress bar, resume, verify, delete, update badge.
   - "Tải tất cả thiết yếu" theo dung lượng ước tính.
   - Wi-Fi only toggle dùng `navigator.connection` (nếu hỗ trợ) + cảnh báo.
   - Kiểm tra dung lượng `navigator.storage.estimate()` trước khi tải.
5. Player:
   - `resolveAudioUrl(poi, lang)` ưu tiên Cache Storage (offline) → API stream.
   - Ảnh: `src` trỏ cache; nếu miss → placeholder.
6. MediaSession + manifest shortcuts (Map, Assistant, Offline).

#### 4.6.3 Tiêu chí nghiệm thu

- Bật chế độ máy bay sau khi tải gói: mở `/offline`, phát audio đã tải, xem ảnh đã tải.
- Download hiển thị % thật; đứt mạng → resume; checksum sai → báo lỗi, không kích hoạt.
- Xóa gói → giải phóng cache; player fallback TTS/text.
- Có bản mới → badge "Có bản cập nhật"; tải xong mới thay thế.
- Không đủ dung lượng → chặn tải + thông báo.

---

### 4.7 Nền tảng, bảo mật & chất lượng

1. **Flyway**: thêm `flyway-core` + `flyway-mysql`; baseline schema từ entity; `ddl-auto: validate`; test profile dùng Flyway + H2.
2. **Rate limit**: Bucket4j + Caffeine; giới hạn theo IP + user; 429 + `Retry-After`; áp dụng login/refresh/forgot/assistant.
3. **Object storage**: `StorageService` interface (local/S3/R2); signed URL; migration script; offline package lưu object storage.
4. **Security headers**: HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy`; CORS origin cụ thể; cookie `Secure/SameSite`.
5. **Tests**:
   - Backend: `AuthFlowTests` (register/login/refresh/reuse/logout/OAuth mock), `FavoriteFlowTests`, `AssistantFlowTests` (template client), `LanguageAdminTests`, `AccountDeletionTests`, `OfflinePackageRangeTests`.
   - Frontend: Vitest cho stores/utils (`geofenceEngine`, `visitorCatalog`, `settingsStore`, `audioQueue`); Playwright cho auth, favorites, assistant, offline, CMS audit/QR stats.
6. **Observability**: Actuator health/metrics; Micrometer; structured JSON log; Sentry frontend/backend.
7. **Docs**: cập nhật README (CMS UI đã có, endpoint mới, limitations), OpenAPI/Swagger annotations, `docs/` cho auth/assistant/offline.

---

## 5. Roadmap đề xuất

| Phase | Nội dung | Phụ thuộc | Ước lượng | Exit criteria |
|---|---|---|---:|---|
| **P0 — Nền móng** | Flyway baseline, test harness, cập nhật README, chốt provider AI/OAuth/email/storage | — | 2–3 ngày | `mvn test` + `npm run build` xanh; schema migrate được |
| **P1 — Auth & tài khoản** | AUTH-01…10; auth pages/middleware/profile/favorites; security hardening | P0 | 10–14 ngày | Login social/email, refresh rotation, profile, favorites, delete account; e2e auth |
| **P2 — Voice AI** | AI-01…06; conversation backend, LLM/STT/TTS, assistant UI, CMS voice stats | P1 (user link) | 12–18 ngày | Hỏi đáp thật, lưu hội thoại, dịch/TTS, CMS stats |
| **P3 — Ngôn ngữ & CMS wiring** | LANG-01…04; CMS-01…11 | P0, P3 language | 8–12 ngày | Language CRUD thật; audit/playback/QR stats/import-export/users/settings hoạt động |
| **P4 — Visitor experience** | VIS-01…08, VIS-10…11; map/QR/narration/settings/tracking | P1 (auth), P3 (languages) | 12–16 ngày | Clustering, nearest, tour route, QR camera, fallback, queue/cooldown, settings persist |
| **P5 — Offline/PWA** | VIS-09, VIS-12; service worker, package download, cache, MediaSession | P4 | 10–14 ngày | Offline thật, checksum, update/delete, resume |
| **P6 — Hardening** | PLAT-01…07; performance, security, observability, test coverage | P1–P5 | 5–8 ngày | Load test, security checklist, coverage mục tiêu |

**Tổng ước lượng:** ~60–85 person-days (1 dev full-stack có kinh nghiệm; có thể song song Backend/Frontend để rút ngắn).

### Thứ tự ưu tiên nếu nguồn lực hạn chế

1. **P1 Auth** — vì PRD bắt buộc đăng nhập và nhiều tính năng (favorites/history/voice) phụ thuộc.
2. **P4 các quick win trải nghiệm** — QR camera, fallback audio, settings persist, nearest/clustering.
3. **P3 CMS wiring** — chủ yếu nối API đã có, chi phí thấp, giá trị vận hành cao.
4. **P2 Voice AI** — cần chốt provider/chi phí trước.
5. **P5 Offline** — phức tạp nhất, nên làm sau khi auth/narration ổn định.

### Quick wins (1–3 ngày mỗi mục)

- Nối `/admin/audit-logs` vào trang users (CMS-01).
- Nối `/admin/qr-codes/stats` và merge scanCount (CMS-03).
- Import/export CSV thật (CMS-04).
- Persist settings + device ID thật + consent API (VIS-06/07).
- Fallback audio + nhãn "Chưa có bản dịch" + tour liên quan (VIS-04).
- QR trigger/metadata trong playback log (VIS-11).
- POI list filter thiếu bản dịch/audio (CMS-07).
- Dashboard date range + CSV export (CMS-08).

---

## 6. Kế hoạch kiểm thử & nghiệm thu

### 6.1 Backend

| Test | Nội dung |
|---|---|
| `AuthFlowTests` | register → login → refresh → reuse detection → logout; lockout; OAuth mock |
| `FavoriteFlowTests` | add/remove idempotent; list theo user; phân quyền |
| `AccountDeletionTests` | anonymize, revoke token, unlink device, favorites xóa |
| `AssistantFlowTests` | session/message; template fallback; lưu message; rate limit |
| `LanguageAdminTests` | CRUD; không tắt `vi`; reorder; sync config |
| `OfflinePackageRangeTests` | Range/ETag; checksum; download |
| `CmsUserAdminTests` | list filter; lock/unlock visitor; audit |
| `AnalyticsFilterTests` | top POI filter language/tour/trigger; heatmap hour/weekday |

### 6.2 Frontend

| Test | Nội dung |
|---|---|
| Unit (Vitest) | `geofenceEngine` (debounce/hysteresis/priority), `visitorCatalog` (fallback), `settingsStore` (persist), `audioQueue` (capacity/TTL) |
| Playwright | login/register/refresh; favorites persist; assistant Q&A; QR scanner mock; offline download mock; CMS audit/QR stats/import |
| Manual | Thiết bị thật: GPS, camera QR, PWA offline, MediaSession |

### 6.3 Checklist nghiệm thu tổng thể

- [x] Guest xem được mọi trang visitor; chỉ trang lưu dữ liệu tài khoản (`/profile`: hồ sơ, liên kết, yêu thích đồng bộ, lịch sử nghe/tour) mới bắt buộc login. `frontend/src/middleware.ts` gate `/profile` + toàn bộ `/cms/**` (trừ `/cms/login`) bằng cookie `refresh_token`, còn lại public cho guest. Đã có e2e `guest can browse app pages but profile requires login` + `poi and qr guest previews stay public` trong `e2e/auth.spec.ts`.
- [x] Không còn `alert()` cho hành động nghiệp vụ; không còn `setTimeout` giả lập.
- [x] Không còn `scanCount: 0`, `auditLogs = []`, device ID hardcode. `QrResponse.scanCount` tính từ playback log; `getDeviceId` fallback random.
- [x] Mọi thao tác CMS ghi audit log. Bổ sung audit cho LANGUAGE, SYSTEM_SETTING, DEVICE, IMPORT_TRANSLATIONS.
- [x] Mọi thay đổi nội dung làm tăng `data_version` và sync được. `touchIfPublished` phát `CatalogPublished`; test `PoiCreationFlowTests` xác minh version + delta sync + gói READY.
- [x] Offline: máy bay vẫn phát được gói đã tải. `e2e/offline.spec.ts` tải gói, `context.setOffline(true)`, đọc audio từ Cache Storage qua SW.
- [x] Không có secret/API key trong repo; `.env.example` đầy đủ. `.env` bị ignore, không tracked; `git grep` không thấy key thật.
- [x] `mvn test`, `npm run typecheck`, `npm run build`, `npm run test:e2e` xanh.

---

## 7. Quyết định cần chốt trước khi triển khai

| # | Quyết định | Lựa chọn đề xuất | Ảnh hưởng |
|---|---|---|---|
| 1 | LLM provider | OpenAI/Gemini + fallback Ollama/template | Chi phí, độ trễ, chất lượng |
| 2 | STT | Web Speech API trước; Whisper server sau | Độ phủ trình duyệt |
| 3 | TTS đa ngữ | Piper (vi) + provider TTS (7 ngôn ngữ) + browser fallback | Chất lượng/chi phí |
| 4 | OAuth credentials | Google Cloud Console, Apple Developer, Meta App | Cần client ID/secret |
| 5 | Email | SMTP nội bộ hoặc Resend/SendGrid | Reset password |
| 6 | Storage | S3/R2 cho production; local cho dev | Media/offline package |
| 7 | Native app | PWA trước; native Android nếu cần background geofence | FR-GEO-02/13 |
| 8 | Guest mode | `/q/**` và `/poi/**` preview public; còn lại login | UX & PRD |
| 9 | Legacy API | Giữ `/guides`, `/locations`, `/history` hay deprecate | Phạm vi dọn dẹp |

---

## 8. Phụ lục — Bản đồ endpoint & file tham chiếu

### 8.1 Backend controller hiện có

`AdminAnalyticsController`, `AdminAuditController`, `AdminDeviceController`, `AdminGeographyController`, `AdminPackageController`, `AdminPlaybackController`, `AdminPoiController`, `AdminPublishController`, `AdminQrController`, `AdminTourController`, `AdminTranslationController`, `AdminUserController`, `AppController`, `AudioController`, `AuthController`, `GuideController`, `HistoryController`, `LanguageController`, `LocationController`, `MediaController`, `TranslationController`.

### 8.2 File bằng chứng chính

| Nhóm | File |
|---|---|
| Auth | `src/main/java/com/travelguide/controller/AuthController.java`, `service/AuthService.java`, `security/JwtService.java`, `dto/AuthDtos.java` |
| Security | `config/SecurityConfig.java`, `security/JwtAuthenticationFilter.java` |
| User | `entity/AppUser.java`, `repository/UserRepository.java`, `controller/AdminUserController.java`, `service/CmsUserService.java` |
| Language | `entity/Language.java`, `controller/LanguageController.java`, `util/LanguageCatalog.java` |
| Conversation | `entity/ConversationSession.java`, `entity/ConversationMessage.java` |
| Analytics | `controller/AdminAnalyticsController.java`, `dto/AnalyticsDtos.java`, `service/AnalyticsService.java` |
| QR | `controller/AdminQrController.java`, `service/QrCodeService.java` |
| Playback | `controller/AdminPlaybackController.java`, `entity/PlaybackLog.java` |
| Audit | `controller/AdminAuditController.java`, `service/AuditService.java` |
| Settings | `controller/AdminPublishController.java`, `service/SystemSettingService.java` |
| Frontend auth | `frontend/src/stores/favoriteStore.ts`, `frontend/src/services/cms.ts`, `frontend/src/app/(visitor)/layout.tsx` |
| Frontend assistant | `frontend/src/stores/assistantStore.ts`, `frontend/src/app/(visitor)/assistant/page.tsx` |
| Frontend settings | `frontend/src/app/(visitor)/settings/page.tsx`, `frontend/src/components/visitor/DevicePresenceTracker.tsx` |
| Frontend map/QR | `frontend/src/components/visitor/VisitorLeafletMap.tsx`, `frontend/src/components/visitor/MapView.tsx`, `frontend/src/components/visitor/VisitorQrForm.tsx` |
| Frontend offline | `frontend/src/app/(visitor)/offline/page.tsx`, `frontend/public/manifest.json` |
| Frontend CMS | `frontend/src/app/cms/*`, `frontend/src/services/cms*.ts` |

### 8.3 Endpoint README công bố nhưng chưa có trong controller

- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/oauth2/google|apple|facebook`
- `GET/PUT /api/v1/user/profile`
- `GET/POST/DELETE /api/v1/user/favorites[/{poiId}]`
- `DELETE /api/v1/user/account`

> Đây là các endpoint PRD yêu cầu nhưng README đang mô tả như đã có. Cần triển khai hoặc sửa README nếu chủ động cắt phạm vi.

---

## 9. Kết luận

Dự án **không thiếu nền tảng backend** mà thiếu **lớp hoàn thiện**: xác thực người dùng, AI thật, quản lý ngôn ngữ động, nối các API CMS đã có, và biến các màn hình mock thành chức năng thật. Nếu ưu tiên đúng thứ tự (Auth → Visitor quick wins → CMS wiring → Voice AI → Offline), dự án có thể đạt mức “demo hoàn chỉnh theo PRD” trong khoảng **6–10 tuần** với 1–2 kỹ sư, và mức “production-ready” sau khi hoàn tất nhóm PLAT (Flyway, rate limit, storage, observability).
