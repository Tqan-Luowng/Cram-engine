# CramEngine

**Học hiểu bản chất · Luyện code thực chiến · Ôn thi tốc độ cao — chạy Local/LAN cùng CortexPrep API.**

> **CramEngine** không chỉ là app làm trắc nghiệm. Đây là một không gian học tập khép kín giúp bạn đi trọn một vòng: **đọc bản đồ kiến thức toàn môn → luyện bài LeetCode/Codeforces (có giải thích 2 tầng khi bí) → nạp tài liệu PDF/DOCX → tóm tắt toàn diện → luyện đề thông minh 5 pha → chẩn đoán lỗ hổng gốc bằng AI.**

---

## App này làm được những gì?

### 1. Ôn thi & Luyện trắc nghiệm 5 pha (Nhanh, sâu, không học vẹt)
- **Chiến lược (`StrategyView`):** Phân bổ thời gian theo đồng hồ nhịp 60 phút, chỉ rõ vùng trọng tâm và quy tắc loại trừ nhanh (`eliminationRules`).
- **Phân loại nhanh (`TriageView`):** Lọc câu hỏi thành 3 nhóm **A** (nắm vững), **B** (hiểu bản chất), **C** (cần nhớ) và gắn cờ **TRAP** (bẫy đề).
- **Cụm khái niệm & Bẫy (`CheatSheetView`):** Mô hình tư duy (`mentalModel`), cặp khái niệm dễ nhầm (`confusablePairs`), bảng phản xạ có phím `Tab` che đáp án tự nhẩm.
- **Đấu trường trắc nghiệm (`QuizArena`):** Đảo đáp án thông minh (tự khóa câu *"Tất cả các đáp án trên"*), soi khác biệt phương án (Diff), ghi chú mẹo nhớ riêng, và **Danh sách tử thần (Death List)** bắt trả lời đúng liên tiếp mới được thoát.
- **Tờ Chốt Hạ (`LastLookView`):** Gom toàn bộ từ khóa neo & mẹo nhớ cá nhân cho 5 phút cuối trước giờ thi, hỗ trợ mở trên điện thoại qua **mã QR mạng LAN**.

### 2. Thư viện "Tài liệu" — Bản đồ Kiến thức Đầy đủ theo Môn
- Hiển thị kiến thức theo cây **2 cấp (Nhánh lớn → Mục con)** đóng/mở gọn gàng, không sót nhánh hay mục con cốt lõi.
- Mỗi mục con gồm: giải thích ngắn gọn đủ bản chất, ý cốt lõi (`keyPoints`), đoạn code/ví dụ, hộp cảnh báo **Bẫy hay nhầm & Lưu ý thực tế** (`commonMistakes`), và **chip từ khóa `Tự đào sâu`** (bấm 1 phát mở Google Search hoặc copy nhanh).
- **Tìm kiếm & lọc tức thì** (`Tất cả` / `Chưa đọc` / `Cần đào sâu` / `Đã nắm`), lưu tiến độ học cục bộ cho từng mục.
- Liên kết thẳng sang bộ đề trắc nghiệm của môn (`Luyện trắc nghiệm môn này`).
- Đi kèm skill **`.agents/skills/subject-guide-compiler`** để đưa tài liệu mới cho Agent là tự tổng hợp chuẩn `.guide.json` thả vào `backend/data/guides/`.

### 3. Luyện LeetCode / Codeforces gắn ngay theo từng Nhánh học
- Mỗi nhánh phù hợp (cú pháp/logic, chuỗi/`StringBuilder`, OOP, Collections, JS Async/Promise...) có mục thu gọn **`Luyện LeetCode / Codeforces (X/Y đã xong)`** với các bài **miễn phí**.
- Tick đánh dấu tiến độ riêng ngay trong app (`Đã xong` / `Đang kẹt`).
- **Hộp giải thích khi bị kẹt 2 tầng chống lộ đáp án (0 tốn token API):**
  - *Tầng 1:* bấm **`Bị kẹt? Xem gợi ý & giải thích`** → xem *Hướng nghĩ*, *Tại sao lại code như này*, và *Áp dụng kiến thức vừa học như nào*.
  - *Tầng 2:* bấm riêng **`Hiện gợi ý code`** → mới mở đoạn code mẫu ngắn gọn.

### 4. Tích hợp CortexPrep API (AI Backend cho PDF/DOCX)
- **Nạp PDF / DOCX trực tiếp** trong `ImportModal` → tự chuyển Markdown cục bộ (0 token AI), giữ dấu đáp án tô màu/highlight/bold & trích ảnh nhúng.
- **Kho tài liệu đã nạp:** Chọn lại tài liệu cũ, tải **Export Bundle** cho Agent soạn đề (0 tốn quota API), hoặc xóa tài liệu.
- **Tóm tắt toàn tài liệu (Map-Reduce):** Theo dõi tiến độ trực tiếp, hiển thị có cấu trúc (`Tổng quan`, `Chi tiết từng phần`, `Kiến thức cốt lõi`, `Mục tiêu học tập`) + nút Copy Markdown.
- **Tự tạo gói `.cram.json` v1.0** với 2 chế độ: *Slide / Giáo trình (hiểu sâu)* và *Ngân hàng đề (giữ nguyên câu gốc)*.
- **Giải thích sâu & Chẩn đoán cả Death List:** Giải thích cặn kẽ từng câu sai/đoán bừa (kèm trích dẫn mục tài liệu gốc) và gom nhóm lỗ hổng gốc ngay trong `QuizArena`.

---

## Kiến trúc & Cổng mặc định

| Thành phần | Công nghệ | Cổng |
| --- | --- | --- |
| **CramEngine UI** | React + Vite + Tailwind CSS | `5173` |
| **CramEngine Backend** | Node.js + Express (JSON packs, guides, progress store & CortexPrep proxy) | `3001` |
| **CortexPrep API** | Python FastAPI + SQLite + PyMuPDF + `google-genai` | `8000` |

---

## Chạy nhanh (1-click)

- **Cách 1 (Windows):** Click đúp **`start-all.bat`** — tự bật cả 3 service (`:8000`, `:3001`, `:5173`) và mở trình duyệt tại `http://localhost:5173/`.
- **Cách 2 (Terminal):**
  ```powershell
  npm run dev
  ```

*(Script `dev.mjs` tự tìm `../smart_ai_tutor/api/.venv/Scripts/python.exe` để khởi động CortexPrep API nếu có; nếu không tìm thấy sẽ chạy riêng CramEngine.)*

## Đặc tả dữ liệu

- Bộ đề trắc nghiệm `.cram.json`: [CRAM_PACK_SPEC.md](./CRAM_PACK_SPEC.md) (`backend/data/packs/`)
- Tài liệu môn học `.guide.json`: [SUBJECT_GUIDE_SPEC.md](./SUBJECT_GUIDE_SPEC.md) (`backend/data/guides/`)

## Build production

```powershell
npm run build
npm run start
```
