# CRAM_PACK_SPEC — Khuôn chuẩn File `.cram.json` cho CramEngine

Khi người dùng gửi một ngân hàng đề cương mới (PDF, DOCX, Web, Text, JSON) cho Agent, Agent phân tích đề, lập chiến lược và xuất 1 file `<deck-id>.cram.json` vào thư mục:

`backend/data/packs/<deck-id>.cram.json`

Web App sẽ tự động nhận bộ đề mới ngay lập tức mà không cần restart server.

## Cấu trúc JSON chuẩn (`schemaVersion: "1.0"`)

```json
{
  "schemaVersion": "1.0",
  "meta": {
    "deckId": "ten-mon-2026",
    "title": "Tên Môn Học (N câu)",
    "createdAt": "YYYY-MM-DD",
    "learnerProfile": "Mô tả nền tảng & điểm mạnh/yếu của người học",
    "recommendedMinutes": 60
  },
  "strategy": {
    "summary": "Tóm tắt chiến lược 2-3 câu đánh thẳng vào nút thắt điểm số",
    "timeAllocation": [
      { "phase": "triage", "label": "Rà nhanh nhóm A", "minutes": 5 },
      { "phase": "compress", "label": "Đọc Cụm nén & Bẫy", "minutes": 15 },
      { "phase": "drill", "label": "Làm đề mù B + C + TRAP", "minutes": 25 },
      { "phase": "deathlist", "label": "Xử tử câu sai", "minutes": 10 },
      { "phase": "lastlook", "label": "Chốt hạ 5 phút cuối", "minutes": 5 }
    ],
    "eliminationRules": [
      { "id": "R1", "title": "Tên quy tắc", "spot": "Dấu hiệu nhận diện đáp án nhiễu", "action": "Cách loại trừ / chọn" }
    ]
  },
  "clusters": [
    {
      "id": "cl_id",
      "category": "Tên chương/chủ đề",
      "priority": "high | medium | low",
      "title": "Tên cụm khái niệm",
      "mentalModel": "Mô hình tư duy bản chất trong 2-3 dòng",
      "keywordMap": [
        { "cue": "Từ khóa / câu hỏi dấu hiệu", "target": "Đáp án chốt" }
      ],
      "confusablePairs": [
        { "conceptA": "Khái niệm A", "conceptB": "Khái niệm B", "distinction": "Điểm khác biệt duy nhất" }
      ],
      "questionIds": ["1", "2"]
    }
  ],
  "questions": [
    {
      "id": "1",
      "num": 1,
      "category": "Tên chủ đề",
      "kind": "theory | exercise",
      "defaultBucket": "A | B | C",
      "isTrap": false,
      "clusterId": "cl_id",
      "stem": "Nội dung câu hỏi",
      "options": ["Phương án 1", "Phương án 2", "Phương án 3", "Phương án 4"],
      "correctIndex": 0,
      "lockOptionOrder": false,
      "siblingIds": ["165"],
      "keyCue": "Từ khóa neo ngắn gọn dùng cho Tờ Chốt Hạ",
      "shortExplain": "Giải thích 1 dòng vì sao đúng & vì sao phương án kia là bẫy",
      "defaultMnemonic": "Mẹo nhớ nhanh (nếu là câu nhóm C hoặc TRAP)"
    }
  ]
}
```

## Quy ước phân nhóm `defaultBucket` + `isTrap`
- **`A` (Biết sẵn / Suy ra ngay):** Người học đã vững từ nền tảng, chỉ lướt 2 phút để xác nhận.
- **`B` (Hiểu bản chất để suy ra):** Lý thuyết hoặc cú pháp có logic nền; gom vào `clusters`.
- **`C` (Thuần ghi nhớ):** Con số, tên gọi, thao tác UI, liệt kê, định nghĩa giáo trình.
- **`isTrap: true` (Cờ độc lập):** Đáp án chấm thi lệch chuẩn thực tế, câu có 2 biến thể đáp án khác nhau, hoặc bẫy ngôn từ dễ mất điểm oan với người giỏi.
