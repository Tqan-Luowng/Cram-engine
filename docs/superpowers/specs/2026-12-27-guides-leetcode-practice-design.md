# Design Spec (Short): Tích hợp "Luyện LeetCode / Codeforces" vào mục Tài liệu (CramEngine)

- **Ngày lập:** 2026-12-27
- **Quy mô:** Small change (mở rộng `.guide.json`, `guideLoader.js`, `GuidesView.jsx` và skill `subject-guide-compiler`)
- **Trạng thái:** Chờ duyệt trước khi triển khai code

---

## 1. Mục tiêu & Phạm vi

- **Mục tiêu:** Trong mỗi nhánh/session của mục **Tài liệu** (`GuidesView`), nếu nhánh đó phù hợp để luyện lập trình/SQL, hiển thị thêm một mục thu gọn **"Luyện LeetCode / Codeforces (X/Y đã xong)"**. Khi bấm vào sẽ mở danh sách các bài tập miễn phí kèm độ khó, mục tiêu rèn luyện và nút tick đánh dấu tiến độ đã làm.
- **Ngoài phạm vi (Non-goals):**
  - Không dựng trình biên dịch/chạy code trong CramEngine (bấm link mở thẳng tab LeetCode/Codeforces).
  - Không tự động đồng bộ trạng thái AC từ tài khoản LeetCode/Codeforces (user tự tick thủ công nhanh gọn, lưu cục bộ).
  - Không gắn bài tập vào các nhánh không phù hợp (VD: Swing GUI, Deploy Render, lý thuyết thuần túy) — nhánh nào rỗng thì ẩn hoàn toàn mục này.
  - Không thay đổi luồng 6 pha làm quiz hiện có.

## 2. Phương án đã cân nhắc & Lựa chọn

- **Phương án 1 (Đã chọn):** Gắn `practiceProblems[]` ở cấp **Nhánh/Session** (`branch.practiceProblems`), hiển thị 1 thanh đóng/mở gọn ở cuối mỗi nhánh, mỗi bài gắn nhãn mục con liên quan (`topicTitle` / `topicId`). Chọn vì đúng luồng *"mỗi session có 1 mục bấm mở ra luyện"*, giao diện thoáng và không bị trùng bài khi 1 bài rèn nhiều mục con.
- **Phương án 2 (Loại):** Gắn riêng ở từng mục con (`topic.practiceProblems`) — dễ rối mắt khi nhánh có 6–8 mục con và dễ trùng bài.
- **Phương án 3 (Loại ở v1):** Lai cấp nhánh + chip lọc mục con — chưa cần ở v1 khi mỗi nhánh chỉ chọn lọc 2–5 bài chất lượng cao.

## 3. Thiết kế Schema & Lưu trữ (Tương thích ngược 100%)

### 3.1. Mở rộng `branch` trong `.guide.json` (`SUBJECT_GUIDE_SPEC.md`)
Thêm mảng tùy chọn `practiceProblems` vào mỗi `branch` (mặc định `[]`):

```json
"practiceProblems": [
  {
    "id": "lc-1",
    "platform": "leetcode",
    "code": "LC 1",
    "title": "Two Sum",
    "url": "https://leetcode.com/problems/two-sum/",
    "difficulty": "Easy",
    "focus": "Áp dụng HashMap để tìm cặp phần tử trong O(n)",
    "relatedTopic": "List, Set, Map & Generics",
    "stuckGuide": {
      "hint": "Thay vì 2 vòng lặp O(n^2), khi duyệt tới nums[i], chỉ cần kiểm tra phần bù (target - nums[i]) đã xuất hiện trước đó chưa.",
      "whyThisApproach": "Dùng HashMap lưu (giá_trị -> chỉ_số) giúp tra cứu phần bù trong O(1), giảm độ phức tạp từ O(n^2) xuống O(n) chỉ với 1 vòng lặp.",
      "knowledgeApplied": "Áp dụng trực tiếp HashMap (containsKey, get, put) trong nhánh Collection Framework kết hợp vòng lặp for theo chỉ số.",
      "codeHint": "Map<Integer, Integer> seen = new HashMap<>();\nfor (int i = 0; i < nums.length; i++) {\n  int need = target - nums[i];\n  if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n  seen.put(nums[i], i);\n}"
    }
  }
]
```
- `platform`: `"leetcode"` | `"codeforces"`
- Chỉ dùng **bài miễn phí (Free)**, URL chuẩn dạng `https://leetcode.com/problems/<slug>/` hoặc `https://codeforces.com/problemset/problem/<contest>/<index>`.
- `stuckGuide` *(tùy chọn nhưng bắt buộc trong skill `subject-guide-compiler`)*: được biên soạn sẵn 1 lần khi tạo `.guide.json` → **0 tốn token API khi người học bấm xem**, và ẩn mặc định để không làm lộ đáp án trước khi tự nghĩ.

### 3.2. Lưu tiến độ làm bài (`guides.progress.json`)
Tận dụng file `backend/data/userdata/guides.progress.json` hiện tại mà **không phá vỡ** dữ liệu cũ (tương thích ngược):
- Key trạng thái topic giữ nguyên: `"oop-encapsulation": "understood"`
- Key trạng thái bài code dùng tiền tố `"prob:"`: `"prob:lc-1": "solved"` | `"stuck"` (hoặc xóa khi về `"todo"`).
- Hoặc tách endpoint/tham số `kind: "topic" | "problem"` trong `PATCH /api/guides/:id/progress` (gọn, không cần tạo thêm file mới).

## 4. Giao diện & Trải nghiệm (`GuidesView.jsx`)

1. **Thanh thống kê trên đầu trang:** Hiển thị thêm bộ đếm `Bài code: X/Y đã xong` (chỉ hiện nếu tài liệu có ít nhất 1 bài `practiceProblems`).
2. **Cuối mỗi Nhánh (`branch` có `practiceProblems.length > 0`):**
   - Thanh nút thu gọn mặc định: **`Luyện LeetCode / Codeforces`** + badge tiến độ `X/Y đã xong` + mũi tên đóng/mở.
   - Khi bấm mở, hiện danh sách từng bài gọn gàng:
     - Badge nền tảng (`LeetCode` màu cam / `Codeforces` màu xanh dương) + mã bài (`LC 1`, `CF 4A`) + badge độ khó (`Easy`/`Medium`/`800`).
     - Tên bài bấm mở trực tiếp trong tab mới (`target="_blank"`).
     - Dòng mô tả ngắn (`focus`) + nhãn mục con liên quan (`relatedTopic`).
     - 2 nút trạng thái nhỏ: **`Đã xong`** (xanh lá) / **`Đang kẹt`** (vàng cam), bấm lại để bỏ chọn.
     - Nút **`Bị kẹt? Xem gợi ý`** (ẩn mặc định, không lộ đáp án) mở ra khung giải thích **2 tầng chống spoil**:
       1. **Tầng 1 (Tư duy & Liên kết bài học):** hiển thị `Hướng nghĩ (hint)`, `Tại sao lại code như này (whyThisApproach)` và `Áp dụng kiến thức vừa học (knowledgeApplied)`.
       2. **Tầng 2 (Nút riêng "Hiện gợi ý code"):** bấm thêm 1 nhịp nữa mới mở khối `codeHint` (đoạn code khung / mẫu ngắn gọn).

## 5. Cập nhật Skill `subject-guide-compiler`
Cập nhật `.agents/skills/subject-guide-compiler/SKILL.md`:
- Bổ sung quy tắc chọn lọc `practiceProblems` ở cấp `branch`: chỉ thêm cho môn/nhánh phù hợp (lập trình, CTDL&GT, SQL, JS Async), **chỉ chọn bài Free (không lấy LeetCode Premium)**, tối đa 2–5 bài/nhánh xếp từ dễ đến vừa, mỗi bài phải có `focus` và đầy đủ `stuckGuide` (`hint`, `whyThisApproach`, `knowledgeApplied`, `codeHint`).

## 6. Kế hoạch thực hiện theo 4 bước nhỏ (kèm kiểm thử sau mỗi bước)

| Bước | Nội dung thực hiện | Cổng kiểm thử |
|---|---|---|
| **L1: Schema & Backend** | Cập nhật `SUBJECT_GUIDE_SPEC.md`, mở rộng `backend/src/guideLoader.js` (normalize `practiceProblems`, hỗ trợ lưu tiến độ `prob:<id>` với trạng thái `todo` \| `solved` \| `stuck`), cập nhật `GET /api/guides` trả thêm `totalProblems`/`solvedProblems` và `PATCH /api/guides/:id/progress` trong `backend/app.js` + `frontend/src/api.js`. | `node --check` + chạy test Node xác nhận đọc/ghi tiến độ `prob:` không làm mất tiến độ `topic` cũ. |
| **L2: UI `GuidesView.jsx`** | Thêm thanh đóng/mở **"Luyện LeetCode / Codeforces"** cuối mỗi nhánh có bài, hiển thị badge nền tảng/độ khó/mục tiêu/link mở tab mới, nút tick `Đã xong` / `Đang kẹt`, và bộ đếm tổng trên đầu trang. | `npm run build` pass 0 lỗi. |
| **L3: Cập nhật Skill & Nạp bài thật** | Cập nhật `.agents/skills/subject-guide-compiler/SKILL.md`; bổ sung các bài **LeetCode / Codeforces miễn phí chuẩn xác** vào 2 tài liệu có sẵn: `java-core-complete.guide.json` (Java Core, StringBuilder, Array, HashMap, Recursion...) và `nodejs-ai-complete.guide.json` (LeetCode 30 Days of JS: Promise, Async, Array/Closure cho các nhánh phù hợp, để trống các nhánh Deploy/MongoDB). | Chạy `loadAllGuides()` xác nhận tổng số bài hợp lệ, URL đúng định dạng, không có lỗi JSON. |
| **L4: Kiểm thử cuối & Push** | Build lại frontend, kiểm tra API live (hoặc test trực tiếp loader), commit & push lên `https://github.com/Tqan-Luowng/Cram-engine.git`. | `node --check` + `npm run build` + `git status` sạch. |
