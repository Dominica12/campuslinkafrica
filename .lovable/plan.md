# CampusLink Platform Updates Plan

Large scope — grouped into 9 focused work packages. Nothing existing removed.

---

## 1. Past Questions — PDF only + size limit + performance

- Enforce `accept=".pdf"` + MIME check (`application/pdf`) + magic-byte check in `PastQuestions.tsx` upload form.
- Add **10MB** max size (configurable const). Show "Max 10MB, PDF only" hint. Toast error on violation.
- Performance: paginate `past_questions` list (20/page), add DB index on `(status, created_at desc)`, lazy-load PDF signed URLs only on click (already the case for downloads).

## 2. Materials Marketplace (new)

- New nav item **Materials** (bottom nav + top header) with icon.
- New table `materials`: `user_id, school, category, title, description, price, file_path, uploader_name, status (pending/approved/rejected), rejection_reason, downloads`.
  - Categories enum: `course_notes | textbook | literature | project | academic | study_guide`.
  - Price cap ₦100–₦20,000, PDF only, 10MB max.
  - Commission: **35% platform / 65% seller**.
- New storage bucket `materials` (private).
- New pages:
  - `/materials` — browse + filters (institution, category, price range, date).
  - `/materials/:id` — detail + buy flow (same proof-of-payment pattern as past questions).
  - `MyMaterials.tsx` — seller dashboard.
  - `/admin/materials` — admin approval queue.
- Extend `purchases` table with `item_type ('past_question' | 'material')` + `material_id` (nullable). Keeps single ledger.
- Update `request_withdrawal` DB function to include material earnings at 65%.

## 3. Institution Coverage

- Replace `nigerianSchools` in `src/lib/data.ts` with comprehensive list: all Federal / State / Private Universities, Polytechnics, Colleges of Education, Schools of Tech (~250 institutions, grouped in code).
- Wire the same list into filter bars for Listings, Roommates, Past Questions, Materials.

## 4. Public Homepage / Restricted actions

- Make `/` (Index) and `/about` publicly accessible (no `ProtectedRoute`).
- Add `useRequireAuth()` helper. On the following triggers, if not authed → toast + redirect to `/auth` with return URL:
  - "Explore listing", homepage "Buy now" on PQ, WhatsApp on featured listing, "View all", clicking PQ icon, Listings icon, Profile icon.
- Message: **"Please Login or Sign Up to continue."**

## 5. About Us button fix

- In `About.tsx`, change CTA button from white bg + white text → `bg-secondary text-secondary-foreground` (yellow with visible text).

## 6. Earnings / Wallet bug fix

- Root cause: earnings computed from purchases with status `approved|completed`, but admin approval may set a different status. Audit `AdminPayments.tsx` — ensure it sets `purchases.status='approved'`.
- Fix `request_withdrawal` function + add matching `wallet_summary` SQL function returning: `total_earnings, total_withdrawn, pending_withdrawals, available_balance` (covering both PQ and materials).
- Update `Withdrawal.tsx` dashboard to show all 4 metrics.
- Add trigger/notification so seller gets notified on payment approval (already exists — verify wired).

## 7. Support & Contact system

- New table `support_tickets`: `user_id, subject, category (question|complaint|technical|suggestion), message, status (open|replied|resolved), admin_reply, replied_at`.
- User page `/support` — submit form + list of own tickets.
- Admin page `/admin/support` — list, reply (updates status→replied), mark resolved, delete.
- Notify user on admin reply.

## 8. Notifications improvements

- Unread badge count on `NotificationBell` (already partial — verify).
- Scrollable dropdown (max-h + overflow-y), preserved history.
- Clicking a single notification marks **only that one** read (patch handler — remove any "mark all" side effect on open).
- Optional: play short sound on new notification via realtime subscription (small `notification.mp3` in `src/assets`).

## 9. Reviews (Materials, Listings, Past Questions)

- New table `reviews`: `user_id, item_type (listing|past_question|material), item_id, rating (1-5), comment, status (pending|approved|rejected)`.
- Review form on each item detail page (auth required).
- Only `approved` reviews displayed publicly; show average rating.
- Admin page `/admin/reviews` — approve / reject / delete.

---

## Technical Notes

**Migrations (single migration file):**

- Create `materials`, `support_tickets`, `reviews` tables with GRANTs + RLS.
- Create `materials` storage bucket (private) via storage tool.
- Alter `purchases`: add `item_type`, `material_id`.
- Replace `request_withdrawal` + add `wallet_summary` SQL function including material earnings.
- Add index `past_questions (status, created_at desc)` and `materials (status, created_at desc)`.

**New files:**

- `src/pages/Materials.tsx`, `MaterialDetail.tsx`, `BuyMaterial.tsx`, `MyMaterials.tsx`
- `src/pages/AdminMaterials.tsx`, `AdminSupport.tsx`, `AdminReviews.tsx`
- `src/pages/Support.tsx`
- `src/components/ReviewsSection.tsx`, `RatingStars.tsx`
- `src/hooks/useRequireAuth.ts`
- `src/lib/institutions.ts` (comprehensive Nigerian institution list)

**Edits:**

- `src/lib/data.ts` (schools → institutions), `PastQuestions.tsx` (PDF/size), `Index.tsx` (public + gated CTAs), `About.tsx` (button fix), `Withdrawal.tsx` (4 metrics), `NotificationBell.tsx`, `App.tsx` (routes, unprotect home/about), `BottomNav.tsx` + `AdminSidebar.tsx` (Materials/Support/Reviews entries).

**Estimated:** ~3 migrations + ~15 new files + ~12 edited files.

---

## Questions before I start

1. **Max PDF file size** for Past Questions & Materials — 10MB, 20MB, or other? 10mb
2. **Materials price range floor** — start at ₦100 like past questions, or higher (e.g. ₦500)?  ₦1000
3. **Notification sound** — include a soft chime, or skip? chime
4. **Reviews** — allow any logged-in user, or only users who purchased/rented the item? logged in users

Reply with answers (or "your call") and I'll implement.