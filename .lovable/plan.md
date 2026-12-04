# Store and JAMB Preparation Centre

## Store and navigation
- Turn the existing Store landing into two clear JAMB and WAEC entry cards using lightweight brand-coloured illustrations, not unofficial examination-board logos.
- Add a JAMB Preparation page with four cards: existing JAMB CBT Practice, free 2027 JAMB Novel, existing JAMB PDF Past Questions, and free My Progress.
- Add a dedicated WAEC destination that preserves its current products and availability. Keep all existing product IDs, prices, orders, entitlements, payments and downloads unchanged.

## Persistent JAMB progress
- Add a private `jamb_cbt_attempts` table for completed sessions: user, completion timestamp, selected subjects, attempted/correct/incorrect counts, score, percentage and a unique session identifier for safe repeat submissions.
- Record results from the existing server-side CBT submission flow only after a valid completed submission. Do not record abandoned sessions or overwrite earlier attempts.
- Allow authenticated students to read only their own progress; prevent client-side inserts, edits and deletion. Admins do not need access to student learning records.
- Build My Progress with real totals, average, highest and latest results, subject breakdown, a trend chart and complete history using the existing chart library and local date/time formatting.

## Reusable novel centre and administration
- Add reusable novel, chapter, practice-question and novel-quiz-history tables with publication states, ordering, difficulty, categories and optional chapter links.
- Add a private cover-storage location and reuse existing rich-text, sanitisation, image-preview and admin-access patterns.
- Add an admin JAMB Novel Manager for novel details, authorised cover, overview/study instructions, character/theme sections, chapter content, ordering, questions, explanations, publishing and preview.
- Add the free registered-user study centre with overview, expandable chapters, characters, themes, chapter/mixed quizzes, results, retry and separate novel quiz history.
- Withhold novel answers until submission and save only the signed-in user's own quiz results.
- Leave all literary content empty until a verified authorised copy of *Wounds to Wings* is supplied; no invented summaries, characters or questions.

## Verification
- Test Store/JAMB/WAEC navigation, existing CBT/PDF payment gates, one persistent record per completed JAMB session, attempt privacy, progress calculations, novel administration/quiz access and empty states.
- Check desktop and mobile in light and dark themes, remove any `[TEST]` fixtures, and report any content or device-specific checks still outstanding.
