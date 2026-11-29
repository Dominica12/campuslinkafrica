# CampusLink – Controlled Admin-Only Test Procedure

Use this for every future update. CampusLink is live data: never create student test accounts.

## 1. Before testing
- Export the database: More → Database → Manage → Settings → Export data.
- Write down the date/time (UTC) you start, so test records can be found later.
- Sign in only with the main administrator account.

## 2. While testing
- Use only the administrator account for purchases, listings, uploads, receipts, refunds and withdrawals.
- Start every test title, description or note with `[TEST]` so it is easy to find.
- Use tiny receipt images and small PDFs; never real customer data.
- Never approve a test item so that it stays visible to real students — reject or delete it after checking.

## 3. After testing (same day)
Remove only records created by the administrator during the test window:
- Orders, purchases, receipts, refunds, transactions, withdrawals, notifications.
- Listings, past questions and materials titled `[TEST]`, with their files/images.
Ask the AI: "Clean up admin test records created since <start time UTC>, items marked [TEST] only."

## 4. Never touch
- Real student accounts and their records.
- Store packages, prices, JAMB/WAEC question collections, CBT settings, Moniepoint account, branding.

## 5. Confirm
- Store shows the four packages with correct prices.
- JAMB CBT and JAMB PDF open for a confirmed buyer only.
- No `[TEST]` items remain in admin lists.
