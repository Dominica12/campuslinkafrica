## 1. Supabase / Backend Info (explainer, no code)

I'll add a short read‑only **Backend Info** section inside the Admin Dashboard ("System Info" card) that lists:
- Project URL (the Lovable Cloud Supabase URL from your env)
- Auth: email/password + Google, configured in Lovable Cloud → Users
- Storage buckets in use: `listing-images` (public), `past-questions` (private), `payment-proofs` (private)
- Tables in use: `profiles`, `user_roles`, `listings`, `past_questions`, `purchases`, `transactions`, `withdrawals`, `reports` (+ new `notifications`, `withdrawal_payments`, `page_visits`)
- A "View Backend" button that opens the Lovable Cloud backend panel where you manage everything (DB, auth, storage, secrets).

No secrets or dashboard URLs are exposed — you manage them via **Cloud → View Backend** in Lovable.

## 2. My Uploads Page

- Remove the "Platform (20%)" deduction display.
- Add a single notice banner: *"CampusLink retains a 20% commission from every successful past question sale."*
- Keep showing: title, price, downloads, your earnings, status.

## 3. Withdrawal System

**Database (migration):**
- Extend `withdrawals` status enum/check to include `paid`.
- Add columns: `paid_at timestamptz`, `paid_by uuid`, `admin_note text`.
- RLS already covers user insert + admin manage; add policy for admin update of payment fields.

**User dashboard (`/wallet` / Withdrawal page):**
- Show available balance, withdrawal form (amount, bank, account number, account name).
- Show user's withdrawal history with statuses: Pending / Approved / Paid / Rejected (with paid date when paid).

**Admin dashboard — new page `/admin/withdrawals`:**
- Table with user name, email, phone, available balance, amount, bank, acct #, acct name, requested at.
- Actions: **Approve**, **Mark Paid**, **Reject** (with optional note).
- Marking paid stores `paid_at` and triggers notification + email.

## 4. Notifications

**Database:** new `notifications` table (`user_id`, `type`, `title`, `body`, `link`, `read_at`).

**Triggers (in app code / edge function, not DB triggers):** create a notification + send email on:
- withdrawal approved / rejected / paid
- past question approved / rejected
- purchase payment confirmed (buyer + seller)
- download link sent (buyer)

**UI:**
- Bell icon in the top nav with unread badge.
- Dropdown list + dedicated `/notifications` page.
- Mark-as-read on click; "Mark all read" action.

**Email:** scaffolded transactional email with one template per event, sent via the existing email infrastructure. (You'll be prompted to set up your sender domain on first run.)

## 5. Admin Analytics Dashboard + GA4

**In‑app analytics (new `/admin/analytics` page):**

Data sources:
- `profiles` → user counts (total / new this week / month).
- `listings` → totals by category (accommodation, roommate), active/removed.
- `past_questions` → totals, approved, rejected, downloads, revenue (from `purchases`).
- `purchases` → total sales, commission (20%), payouts (`withdrawals.paid`), pending withdrawals.
- New `page_visits` table → in‑app traffic (total / unique by `visitor_id` cookie / returning / daily / weekly / monthly).

Visuals (recharts, already in stack):
- Summary stat cards with % growth vs previous period
- Line chart: visitors over time
- Bar chart: revenue per month
- Bar chart: listings by type
- Donut: past question approval breakdown

**GA4 integration:**
- Add `VITE_GA4_MEASUREMENT_ID` env placeholder (`G-XXXXXXXXXX`) in `.env`.
- `src/lib/analytics.ts` loads gtag only if the ID is set and not the placeholder.
- Hook into the React Router so every route change fires `page_view`.
- Tracks: page views, sessions, traffic sources, device type (default GA4), most visited pages, acquisition.
- Admin analytics page shows a "GA4 connected" indicator and a link to open GA4 for deep reports.

**Page visit tracking (in-app):**
- A tiny `usePageTracking` hook inserts into `page_visits` with a `visitor_id` cookie (uuid in localStorage), `path`, `referrer`, `user_agent`, `user_id` (if signed in).
- RLS: inserts allowed for anon + authenticated; reads admin‑only.

## Technical notes

- Migrations: new `notifications`, `page_visits`; alter `withdrawals` (paid status + paid_at/paid_by/admin_note). All with proper GRANTs + RLS.
- Edge function `notify-user` (single endpoint) writes a notification row and invokes `send-transactional-email` with the right template.
- Admin actions (approve/paid/reject) call `notify-user` with the appropriate event.
- No existing functionality removed; admin login, listings flow, past questions flow, payments unchanged.
- 20% commission display remains visible to admins on the Admin Payments / Analytics screens — only hidden from the end‑user "My Uploads" view.

## Files to add / change (high level)
- Migrations: `withdrawals_paid`, `notifications`, `page_visits`.
- New pages: `src/pages/AdminWithdrawals.tsx`, `src/pages/AdminAnalytics.tsx`, `src/pages/Notifications.tsx`.
- New components: `NotificationBell`, `StatCard`, charts.
- New libs: `src/lib/analytics.ts` (GA4), `src/lib/notifications.ts`, `src/hooks/usePageTracking.ts`.
- Edits: `MyUploads.tsx` (remove 20% line + add notice), `Withdrawal.tsx` (show history), admin sidebar/routes, `App.tsx` (page tracking + GA4 init), admin dashboard "System Info" card.
- Edge function: `supabase/functions/notify-user/index.ts`.
- Email: scaffold transactional emails + add templates (withdrawal_approved, withdrawal_rejected, withdrawal_paid, pq_approved, pq_rejected, payment_confirmed, download_sent).