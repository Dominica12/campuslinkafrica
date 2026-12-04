# Store and JAMB Preparation Centre

## Store and navigation
- Turn the existing Store landing into two clear JAMB and WAEC entry cards using lightweight brand-coloured illustrations, not unofficial examination-board logos.
- Add a JAMB Preparation page with four cards: existing JAMB CBT Practice, free 2027 JAMB Novel, existing JAMB PDF Past Questions, and free My Progress.
- Add a dedicated WAEC destination that preserves its current products and availability. Keep all existing product IDs, prices, orders, entitlements, payments and downloads unchanged.

## Persistent JAMB progress
- Add a private `jamb_cbt_attempts` table for completed sessions: user, completion timestamp, selected subjects, attempted/correct/incorrect counts, score, percentage, a server-generated unique session identifier and an immutable per-question result snapshot for later review.
- Extend the existing signed CBT session with its server-generated ID and record results inside the existing server-side submission flow only after trusted answer validation and successful scoring. A unique session ID makes retries idempotent; abandoned or late unscored sessions are not recorded.
- Allow authenticated students to read only their own progress; prevent client-side inserts, edits and deletion. Admin role alone does not grant access to learning records.
- Build My Progress with real totals, average, highest and latest results, subject breakdown, a trend chart, complete history and result review using the existing chart library and local date/time formatting.

## Reusable novel centre and administration
- Add reusable novel, chapter, practice-question and novel-quiz-history tables with publication states, ordering, difficulty, categories and optional chapter links.
- Add a private cover-storage location and reuse existing rich-text, sanitisation, image-preview and admin-access patterns.
- Add an admin JAMB Novel Manager for novel details, authorised cover, overview/study instructions, character/theme sections, chapter content, ordering, questions, explanations, publishing and preview.
- Add the free registered-user study centre with overview, expandable chapters, characters, themes, chapter/mixed quizzes, results, retry and separate novel quiz history.
- Use trusted server-side novel quiz setup, scoring and explanation release, reusing the existing signed-session approach. Keep answers hidden before submission, make completion idempotent, snapshot results for review and prevent student writes to quiz history; admins receive no automatic learning-record access.
- Leave all literary content empty until a verified authorised copy of *Wounds to Wings* is supplied; no invented summaries, characters or questions.

## Verification
- Test Store/JAMB/WAEC navigation, existing CBT/PDF payment gates, one persistent record per completed JAMB session, attempt privacy, progress calculations, novel administration/quiz access and empty states.
- Check desktop and mobile in light and dark themes, remove any `[TEST]` fixtures, and report any content or device-specific checks still outstanding.
