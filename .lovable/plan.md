# JAMB practice and PDF preview validation

## Inspection findings
- The existing question bank contains **606 published JAMB 2025 questions across five subjects**: Accounts (80), Economics (80), English (259), Geography (79), and Literature in English (108).
- All 606 records have explanations and keys pointing to populated answer options. This establishes structural consistency, **not factual correctness**.
- No structured-question CBT or PDF generator exists. Current PDF downloads belong to the legacy paid exam-order system and will remain untouched.
- Questions, references and their private images are currently admin-only. Ordinary test-user access needs a narrowly scoped, read-only permission path.

## Limited implementation
1. Add a separate, signed-in **JAMB 2025 Practice / Incomplete Preview** screen using existing published collections only. Exclude draft and empty collections; do not change publication statuses or records. Keep WAEC unavailable.
2. Provide available-subject selection, navigation, editable answer choices, a configurable practice timer, manual submission, expiry submission, and results with stored correct answers and explanations. Reuse the existing rich-text, equation and reference rendering.
3. Add an incomplete PDF preview grouped by subject, including every published question, its options and linked passages/images. Put keys and explanations in a separate section. Preserve layout using a print-specific view; **Save as PDF** uses the browser print dialog rather than adding a PDF library.
4. Keep all preview functionality separate from products, orders, subscriptions and payments. **Do not publish or sell the test PDF.**

## Validation
- Add focused tests for JAMB/2025/published/nonempty filtering, answer changes, scoring and timer expiry.
- Exercise a signed-in test session on desktop and mobile, including submission and answer review.
- Generate a PDF from the preview, inspect rendered pages for equations, symbols, passages, images, tables, page breaks and the separate answer section. Check the saved file is nonempty and readable; test the print/download controls.
- Check every included record for missing/invalid options, keys, broken reference associations and rendering issues. Review question/key accuracy separately: factual correctness cannot be certified solely from stored keys; discrepancies need review against authoritative questions/marking sources. Do not silently edit existing questions.
- Confirm question records and publication statuses are unchanged and report changed files, tests and outstanding limitations.

## Technical scope
- Reuse React, existing controls, `RichTextView`, DOMPurify, KaTeX and the existing tables/private image bucket.
- Add only the read-only published-preview access needed for authenticated testing, including permission-checked image access. Preserve admin-only editing and draft access.
- No new question bank, attempt tables, payment changes, dashboard redesign or editor changes. Any essential permission migration must be backward-compatible and leave existing data untouched.