# CramEngine

**Local-First Exam Prep & Deep Learning Studio — powered by CortexPrep API.**

> Nền tảng ôn thi & học hiểu tài liệu 5 pha chạy cục bộ/LAN: nạp trực tiếp `.cram.json` hoặc tài liệu PDF/DOCX qua CortexPrep AI, rà nhanh nhóm A/B/C, đọc Cụm nén & Bẫy, làm đề mù có bộ đếm nhịp, xử tử Danh sách tử thần và chẩn đoán lỗ hổng gốc bằng AI.

---

## Tính năng chính

### Luồng luyện tập 5 pha
1. **Chiến lược (`StrategyView`):** Phân bổ thời gian, tóm tắt trọng tâm và quy tắc loại trừ nhanh (`eliminationRules`).
2. **Phân loại nhanh (`TriageView`):** Lọc câu hỏi vào 3 nhóm **A** (nắm vững), **B** (hiểu bản chất), **C** (cần nhớ) và gắn cờ **TRAP**.
3. **Cụm nén & Bẫy (`CheatSheetView`):** Mô hình tư duy (`mentalModel`), cặp khái niệm dễ nhầm (`confusablePairs`), bảng phản xạ có chế độ che đáp án (`Tab`).
4. **Đấu trường trắc nghiệm (`QuizArena`):** Đảo đáp án thông minh, soi khác biệt phương án (Diff), ghi chú mẹo nhớ riêng, và **Danh sách tử thần (Death List)** bắt trả lời đúng liên tiếp mới được thoát.
5. **Tờ Chốt Hạ (`LastLookView`):** Tổng hợp từ khóa neo & mẹo nhớ cá nhân cho 5 phút cuối trước giờ thi (hỗ trợ mở qua LAN bằng mã QR).

### Tích hợp CortexPrep API (AI Backend)
- **Nạp PDF / DOCX trực tiếp** trong `ImportModal` → tự chuyển Markdown (0 token AI), giữ dấu đáp án tô màu/highlight/bold & trích ảnh nhúng.
- **Kho tài liệu đã nạp:** Chọn lại tài liệu cũ, tải **Export Bundle** cho Agent soạn `.cram.json` (không tốn quota API), hoặc xóa tài liệu.
- **Tóm tắt toàn tài liệu (Map-Reduce):** Xem tiến độ thời gian thực, hiển thị có cấu trúc (Tổng quan, Từng phần, Kiến thức cốt lõi, Mục tiêu học tập) + nút Copy Markdown.
- **Sinh gói `.cram.json` v1.0** với 2 chế độ: *Slide / Giáo trình (hiểu sâu)* và *Ngân hàng đề (giữ nguyên câu gốc)*.
- **Giải thích sâu & Chẩn đoán cả Death List:** Giải thích cặn kẽ từng câu sai/đoán bừa (kèm trích dẫn mục tài liệu gốc) và gom nhóm lỗ hổng kiến thức gốc ngay trong `QuizArena`.

---

## Kiến trúc & Cổng mặc định

| Thành phần | Công nghệ | Cổng |
| --- | --- | --- |
| **CramEngine UI** | React + Vite + Tailwind CSS | `5173` |
| **CramEngine Backend** | Node.js + Express (JSON packs & progress store + proxy CortexPrep) | `3001` |
| **CortexPrep API** | Python FastAPI + SQLite + PyMuPDF + `google-genai` | `8000` |

---

## Chạy nhanh (1-click)

### Cách 1: Double-click file `.bat` (Windows)
Chạy **`start-all.bat`** ở thư mục gốc — tự khởi động đồng thời cả 3 service (`:8000`, `:3001`, `:5173`) và mở trình duyệt tại `http://localhost:5173/`.

### Cách 2: Terminal
```powershell
npm run dev
```

*(Script `dev.mjs` sẽ tự tìm `../smart_ai_tutor/api/.venv/Scripts/python.exe` để khởi động CortexPrep API nếu có; nếu không tìm thấy sẽ chạy riêng CramEngine.)*

## Chuẩn dữ liệu `.cram.json`

Xem đặc tả đầy đủ tại [CRAM_PACK_SPEC.md](./CRAM_PACK_SPEC.md). Các gói đề được lưu ở `backend/data/packs/` và tiến độ học ở `backend/data/userdata/`.

## Build production

```powershell
npm run build
npm run start
```
