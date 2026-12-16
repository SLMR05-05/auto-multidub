# Tóm tắt phần việc — session Visitor/Assistant/Voice

Phạm vi: `main` tới commit `d0e4fee` (+ `8c76cb3` cho `.gitignore`). File này chỉ để session CMS tổng hợp vào PRD, không sửa `PRD.md`.

## 1. Module đã làm

| Module | Mô tả 1 dòng | File/route/endpoint chính | Trạng thái & giới hạn |
|---|---|---|---|
| Bản đồ POI toàn bộ | Bản đồ hiện mọi POI đã publish của CMS (không phụ thuộc tour), tự zoom vừa tất cả điểm, có badge tổng số địa điểm; sheet POI trên mobile đóng bằng nút X, bấm điểm khác mở lại | `VisitorLeafletMap.tsx`, `MapView.tsx`, `(visitor)/page.tsx`; route `/` | Hoàn thành, đã verify mobile/desktop |
| Visitor i18n 7 ngôn ngữ | Toàn bộ giao diện visitor + auth dịch đủ `vi/en/zh-CN/th/hi/ko/ja`, đổi ngôn ngữ đổi cả UI lẫn nội dung POI | `frontend/src/lib/i18n.ts`, `hooks/useVisitorI18n.ts`, `VisitorSkipLink.tsx`; áp dụng ở `(visitor)/*`, `(auth)/*` | Hoàn thành; tên ngôn ngữ chuẩn hoá ở frontend (`zh-CN`→Chinese/中文, `th`→Thai/ไทย), không sửa DB |
| Bộ chọn ngôn ngữ bền vững | Danh sách ngôn ngữ mặc định có sẵn ngay khi mở trang; API chỉ ghi đè khi thành công; có nút đổi ngôn ngữ trên header mobile trang bản đồ | `stores/languageStore.ts` (`DEFAULT_VISITOR_LANGUAGES`), `VisitorHeader.tsx`, `(visitor)/page.tsx`, `settings/page.tsx` | Hoàn thành; trước đây API chậm/lỗi là danh sách trống |
| Audio POI theo ngôn ngữ | Chỉ phát file thu sẵn đúng ngôn ngữ bản dịch; không có thì đọc TTS bằng kịch bản của ngôn ngữ đã chọn; đổi ngôn ngữ dừng phát bản cũ | `services/visitorCatalog.ts`, `stores/playerStore.ts`; nguồn `GET /api/v1/app/sync?lang=` | Hoàn thành; giới hạn: máy/users chưa có file thu sẵn ngoài `vi` nên các ngôn ngữ khác dùng giọng đọc trình duyệt |
| Assistant toàn màn hình | Phiên chat full chiều cao/width, chỉ cuộn trong vùng tin nhắn, composer dính đáy; bỏ text giới thiệu, sidebar, gợi ý mẫu và thanh tab | Route `/assistant`, `app/(visitor)/assistant/page.tsx` | Hoàn thành; nút xoá hội thoại bị gỡ cùng header tab |
| Nhận giọng trình duyệt (dictation) | Mic ghi chữ vào ô nhập; mỗi lần nói một instance mới, tự thử lại một lần khi lỗi `network`, nối chữ giữa các lần bấm | `hooks/useSpeechRecognition.ts`, `stores/assistantStore.ts` (cờ `speak` theo lượt voice) | Hoàn thành trong giới hạn: phụ thuộc dịch vụ giọng của trình duyệt (Brave chặn → xem mục dưới) |
| STT phía server (đường bền vững) | Ghi âm bằng MediaRecorder gửi backend chuyển chữ bằng Whisper chạy local; tự dùng cho Brave hoặc khi nhận giọng trình duyệt lỗi mạng/không hỗ trợ | `POST /api/v1/app/assistant/transcribe`; `TranscriptionService` provider `local`; `scripts/stt_transcribe.py`; cấu hình `app.stt.*` | Hoàn thành trên máy dev; giới hạn: máy chạy backend phải cài `faster-whisper` + tải model, cấu hình qua `.env` (`APP_STT_PROVIDER=local`); model `base` độ chính xác vừa |

## 2. Đề xuất sửa/bổ sung PRD

- **FR-SET / mục 22:** ghi rõ danh sách ngôn ngữ có fallback mặc định phía client khi endpoint ngôn ngữ lỗi/chậm, và tên hiển thị chuẩn hoá ở frontend thay vì tin tên trong DB.
- **FR-NAR:** thay chuỗi fallback audio cũ (ngôn ngữ chọn → `en` → `vi`) bằng quy tắc mới: chỉ audio đúng ngôn ngữ bản dịch; không có thì TTS kịch bản của ngôn ngữ đó.
- **FR-MAP:** bổ sung yêu cầu bản đồ hiển thị toàn bộ POI đã publish không phụ thuộc tour, và sheet mobile đóng/mở lại được.
- **Module Assistant (mục 25.3):** sửa lại cho khớp thực tế — đã gỡ gợi ý câu hỏi mẫu (hiện PRD ghi "giữ gợi ý"), ghi rõ mic chỉ ghi chữ vào ô nhập, chat chữ không tự phát tiếng.
- **STT:** bổ sung phương án server `local` (Whisper cục bộ qua `app.stt.provider=local`) và điều kiện cài đặt; ghi chú Brave/không hỗ trợ Web Speech thì dùng đường ghi âm này.
- **NFR/trình duyệt:** ghi rõ nhận giọng trình duyệt phụ thuộc dịch vụ bên ngoài của trình duyệt, có thể lỗi `network` dù có internet.

## 3. Điểm khác PRD cũ

- Đã gỡ **tab Phiên dịch 2 chiều** khỏi assistant (khác UI Specification trước đây), sau đó gỡ luôn **gợi ý câu hỏi mẫu** và **thanh tab**; assistant là một phiên chat duy nhất toàn màn hình.
- Thêm **local STT fallback** (ghi âm → backend Whisper) — PRD cũ không có đường này.
- Thêm **i18n giao diện 7 ngôn ngữ** ở frontend — PRD cũ chủ yếu nói nội dung POI đa ngôn ngữ.
- **Audio POI không còn fallback về `vi`/`en`**: file ngôn ngữ khác không bao giờ thay thế bản dịch đã chọn.
- **Bộ chọn ngôn ngữ có danh sách mặc định dự phòng**, thay vì trống khi API ngôn ngữ chưa trả về.
