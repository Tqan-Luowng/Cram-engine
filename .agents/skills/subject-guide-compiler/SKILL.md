---
name: subject-guide-compiler
description: Use when compiling a comprehensive subject reference guide, curriculum map, or topic breakdown from slides, notes, or a subject name for CramEngine's Tài liệu library so learners see every branch and sub-topic and can self-research deeper online.
---

# Subject Guide Compiler (CramEngine)

## Overview

Compile any subject (from user-provided PDFs/DOCX/notes, an existing CramEngine pack, or a subject name alone) into a **complete, hierarchical `.guide.json` (`schemaVersion: "1.0"`)** stored in CramEngine's `backend/data/guides/` directory.

**Core principle:** Breadth and structural completeness come FIRST; depth per topic stays concise, accurate, and self-contained, with concrete search keywords so learners can go deeper online on any sub-topic that interests them.

## When to Use

- User gives slides, notes, syllabus, or a subject name (e.g., Java, Node.js, CSDL, Mạng máy tính) and wants a reference document for CramEngine's **Tài liệu** tab.
- User asks to summarize a whole course so nothing important is missing across all major branches and sub-topics.
- **Do NOT use** for generating multiple-choice quiz packs (`.cram.json` — those belong in `backend/data/packs/`).

## Mandatory 2-Pass Process

### Pass 1: Complete Syllabus Tree Audit (BEFORE writing details)

1. **Check existing CramEngine context first:**
   - Check `backend/data/packs/` for a matching `<deck-id>.cram.json` to set `meta.linkedDeckId` and spot exam-heavy branches.
   - If the user supplied source files (PDF/DOCX/Markdown), inspect ALL chapters/sessions from start to end — never sample only the beginning.
2. **Build the full 2-level tree (`Branch` → `Topics`) covering the ENTIRE subject:**
   - Every major pillar MUST be its own `branch`.
   - Every canonical sub-concept MUST be its own `topic` (never collapse 4 distinct sub-concepts like Encapsulation, Inheritance, Polymorphism, Abstraction into one single topic).
   - **Gap-fill rule:** If user notes cover only part of a subject or omit foundational branches (e.g., Java notes jump to OOP without Syntax/Operators/StringBuilder, or skip Collections/Exceptions), include the missing standard branches and mark importance cleanly — never leave silent holes in the subject map.
   - **Self-check before Pass 2:** Verify each branch answers *"If a beginner reads only this branch's topic list, would they miss any core sub-topic of that pillar?"* If yes, split or add the missing topic before writing content.

### Pass 2: Compile `.guide.json` (`schemaVersion: "1.0"`)

Output **valid JSON** matching this exact contract and save to:
`backend/data/guides/<guide-id>.guide.json` (inside the CramEngine repo).

```json
{
  "schemaVersion": "1.0",
  "meta": {
    "guideId": "java-core-complete",
    "title": "Lập trình Java — Bản đồ Kiến thức Đầy đủ",
    "subject": "Java",
    "updatedAt": "YYYY-MM-DD",
    "linkedDeckId": "java-2026",
    "overview": "2-3 sentences explaining the subject's big picture and how its major branches connect.",
    "prerequisites": ["Kiến thức nền cần có (hoặc mảng rỗng)"]
  },
  "branches": [
    {
      "id": "oop",
      "order": 1,
      "title": "Lập trình Hướng đối tượng (OOP)",
      "importance": "core",
      "summary": "1-2 sentences capturing why this branch matters and how its topics relate.",
      "topics": [
        {
          "id": "oop-encapsulation",
          "title": "Đóng gói (Encapsulation)",
          "summary": "2-4 plain-text sentences explaining the core idea clearly and completely without textbook bloat.",
          "keyPoints": [
            "Ẩn dữ liệu nội bộ bằng access modifier private",
            "Mở truy cập có kiểm soát qua getter/setter và kiểm tra tính hợp lệ",
            "4 mức truy cập: private < default < protected < public"
          ],
          "codeOrExample": "private int balance;\npublic void deposit(int amt) { if (amt > 0) balance += amt; }",
          "commonMistakes": [
            "Để thuộc tính public làm mất kiểm soát bất biến dữ liệu"
          ],
          "deepDiveKeywords": [
            "Java encapsulation vs abstraction",
            "Java access modifiers private protected default public",
            "Java immutable class design"
          ]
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
            "whyThisApproach": "Dùng HashMap tra cứu O(1) giúp giảm độ phức tạp từ O(n^2) xuống O(n).",
            "knowledgeApplied": "Áp dụng trực tiếp HashMap (containsKey, get, put) và vòng lặp for.",
            "codeHint": "Map<Integer, Integer> seen = new HashMap<>();\nfor (int i = 0; i < nums.length; i++) {\n  int need = target - nums[i];\n  if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n  seen.put(nums[i], i);\n}"
          }
        }
      ]
    }
  ]
}
```

## Practice Problems Rules (LeetCode / Codeforces)

- Attach `practiceProblems` at the **branch level** (`branch.practiceProblems[]`) ONLY for branches that genuinely benefit from coding/SQL practice (e.g., syntax/logic, operators, strings, arrays, recursion, collections, SQL, JavaScript async/closures).
- Leave `practiceProblems` empty (`[]`) for non-applicable branches (e.g., Swing GUI, deployment, pure conceptual ethics).
- Include **2–5 FREE problems** per applicable branch (never LeetCode Premium), ordered easy to medium, with verified standard URLs (`https://leetcode.com/problems/<slug>/` or `https://codeforces.com/problemset/problem/<contest>/<index>`).
- Every problem MUST include a complete `stuckGuide` (`hint`, `whyThisApproach`, `knowledgeApplied`, `codeHint`) so learners can unstick themselves without spending API tokens.

## Required Field Contract (Every Topic Slot)

| Field | Requirement |
| --- | --- |
| `id` | Unique kebab-case (`<branch>-<topic>`) |
| `title` | Clear Vietnamese + standard English technical term in parentheses when helpful |
| `summary` | **Required.** 2–4 plain-text sentences: concise enough to scan in 20 seconds, complete enough to grasp the essence |
| `keyPoints` | **Required.** 3–6 crisp bullets covering syntax/rules/variants/comparisons of that topic |
| `codeOrExample` | Short runnable snippet, formula, or concrete example (`""` only if purely conceptual with no useful snippet) |
| `commonMistakes` | **Required.** 1–3 real traps, edge cases, or slide-vs-reality caveats |
| `deepDiveKeywords` | **Required.** 2–4 concrete, Google-ready search queries (prefer English technical terms for richer documentation) so the learner can immediately research deeper |

## Formatting & Quality Rules

- **Plain text inside JSON strings:** Do NOT wrap prose inside `summary`, `keyPoints`, or `commonMistakes` with raw Markdown `**bold**` or `#` headings; UI renders fields cleanly on its own. Put code strictly in `codeOrExample`.
- **Importance levels:** `core` (must know), `important` (frequently used/tested), `optional` (advanced/nice-to-know).
- **Reality check:** If source slides contain typos, deprecated APIs, or oversimplifications, note the real-world truth inside `commonMistakes`.
- **Validate before finishing:** Parse the saved `.guide.json` (e.g., `node -e "JSON.parse(...)"`), verify every `branch.id` and `topic.id` is unique, and confirm every topic has non-empty `summary`, `keyPoints`, `commonMistakes`, and `deepDiveKeywords`.

## Red Flags — Stop and Fix Before Saving

| Shortcut / Rationalization | Why It Fails | Fix |
| --- | --- | --- |
| "Gộp 4 tính chất OOP vào 1 topic cho gọn" | Violates sub-topic granularity; learner cannot track or search each pillar independently | Split into 4 separate `topics` inside the `oop` branch |
| "Slide không nhắc nhánh X nên bỏ qua luôn" | Leaves blind spots in the subject map | Add missing standard branch/topics (`importance` set accurately) |
| "Tiêu đề đã rõ rồi, khỏi cần `deepDiveKeywords`" | Breaks the self-study deep-dive workflow | Always include 2–4 specific, searchable English/Vietnamese queries |
| "Xuất file `.md` cho nhanh" | CramEngine's **Tài liệu** tab loads `.guide.json` from `backend/data/guides/` | Always output valid `.guide.json` (`schemaVersion: "1.0"`) |
| "Viết dài như sách giáo khoa cho đầy đủ" | Overwhelms the learner and defeats quick scanning | Keep `summary` to 2–4 crisp sentences + 3–6 `keyPoints`; offload deep mastery to `deepDiveKeywords` |
