# SUBJECT_GUIDE_SPEC — Khuôn chuẩn File `.guide.json` cho mục Tài liệu CramEngine

Khi Agent tổng hợp kiến thức một môn học (dùng skill `.agents/skills/subject-guide-compiler/SKILL.md`), Agent xuất 1 file `<guide-id>.guide.json` vào thư mục:

`backend/data/guides/<guide-id>.guide.json`

CramEngine sẽ tự động nhận diện và hiển thị ngay trong mục **Tài liệu** trên thanh điều hướng mà không cần khởi động lại server.

## Cấu trúc JSON chuẩn (`schemaVersion: "1.0"`)

```json
{
  "schemaVersion": "1.0",
  "meta": {
    "guideId": "java-core-complete",
    "title": "Lập trình Java — Bản đồ Kiến thức Đầy đủ",
    "subject": "Java",
    "updatedAt": "2026-12-27",
    "linkedDeckId": "java-2026",
    "overview": "Tóm tắt tổng thể môn học trong 2-3 câu.",
    "prerequisites": ["Tư duy lập trình cơ bản"]
  },
  "branches": [
    {
      "id": "oop",
      "order": 1,
      "title": "Lập trình Hướng đối tượng (OOP)",
      "importance": "core",
      "summary": "Tóm tắt vai trò nhánh này trong 1-2 câu.",
      "topics": [
        {
          "id": "oop-encapsulation",
          "title": "Đóng gói (Encapsulation)",
          "summary": "Giải thích súc tích nhưng đủ bản chất (2-4 câu plain text).",
          "keyPoints": ["Ý chính 1", "Ý chính 2", "Ý chính 3"],
          "codeOrExample": "private int balance;",
          "commonMistakes": ["Bẫy hay gặp hoặc chỗ slide khác thực tế"],
          "deepDiveKeywords": ["Java encapsulation vs abstraction", "Java access modifiers"]
        }
      ],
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
            "hint": "Kiểm tra phần bù (target - nums[i]) đã xuất hiện trước đó chưa.",
            "whyThisApproach": "Dùng HashMap tra cứu O(1) giúp giảm từ O(n^2) xuống O(n).",
            "knowledgeApplied": "Sử dụng HashMap (containsKey, get, put) và vòng lặp for.",
            "codeHint": "Map<Integer, Integer> seen = new HashMap<>();\nfor (int i = 0; i < nums.length; i++) {\n  int need = target - nums[i];\n  if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n  seen.put(nums[i], i);\n}"
          }
        }
      ]
    }
  ]
}
```
