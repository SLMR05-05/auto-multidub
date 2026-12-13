# Thuyết minh tiếng Thái cho bản demo Quận 4

Các file MP3 được tạo tại máy từ lời thuyết minh tiếng Thái của 5 địa điểm. File [manifest.json](manifest.json) ghép mã địa điểm với kịch bản, tên file và thời lượng tính bằng giây. Số 4 được đọc thành chữ สี่ trong bài Chợ Xóm Chiếu.

Dữ liệu MySQL và thư mục lưu trữ của các máy khác không tự đồng bộ qua Git. Nếu cần nạp lại, trong CMS hãy chọn đúng địa điểm theo mã trong manifest, chọn tiếng Thái (th) và tải lên MP3 tương ứng nếu chưa có bản thu. Kiểm tra lại kịch bản trước khi dùng nếu nội dung địa điểm đã thay đổi.

Giọng tổng hợp bằng [Piper th_TH-tsync2-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/th/th_TH/tsync2/medium). Dữ liệu huấn luyện NECTEC TSync2 qua [Vaja Thai](https://huggingface.co/datasets/dubbing-ai/vaja-thai) sử dụng giấy phép [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Bộ MP3 này dành cho demo phi thương mại. Xem [MODEL_CARD](MODEL_CARD) để biết thêm chi tiết.
