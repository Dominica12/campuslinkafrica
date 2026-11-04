# JAMB 2025 pilot validation

## Available experience
- Signed-in students: `/jamb-practice`, also linked from Exam Preparation.
- Admin PDF inspection: `/jamb-preview/pdf`, linked from Question Collections. PDF review is admin-only so students cannot bypass CBT answer withholding.
- Browser print dialog: **Print / Save as PDF**, then choose **Save as PDF**. This is not a one-click attachment download or a paid product.

## Changes
- `supabase/functions/jamb-preview/index.ts`: read-only authenticated collection listing, answer-free session start, user-bound signed temporary session, protected submission/scoring and admin PDF review. Signs only image paths present in permitted content; no public storage grants.
- `src/lib/jambPreview.ts` and `.test.ts`: request types and focused pilot rule tests.
- `src/components/PreviewQuestionContent.tsx`: existing RichTextView reuse, permitted private-image resolution, references and answer formatting.
- `src/pages/JambPractice.tsx`: subject selection, navigation, editable choices, countdown, submission and temporary result review.
- `src/pages/JambPdfPreview.tsx`, `src/pages/jamb-preview.css`: grouped questions, separate keys/explanations, image/font readiness and A4 print layout.
- `src/App.tsx`, `src/pages/ExamPrep.tsx`, `src/pages/AdminQuestionCollections.tsx`: protected pilot routes and links only.
- `src/index.css`: semantic paper-print tokens; `AGENTS.md`: pilot architecture rule. Requirements and checklist recorded separately.
- No dependencies, tables, permission migrations, products, orders, payment changes or legacy download changes.

## Checks performed
- Nine focused tests passed: pilot filtering, independent answer changes, expiry countdown and existing collection validation.
- Real student session: five available subjects; Economics practice included 80 questions; navigation, changed answers, manual submission and automatic submission at one-minute expiry worked.
- Initial responses for all 606 questions contain no `correct_option` or `explanation`. Submission score verified against returned stored keys; direct all-correct submission scored 606/606.
- Signed-out access, draft collection access, student PDF access, altered tokens and foreign-question answers were denied. Direct student reads of all three question-bank tables returned no records; editing policies remain unchanged.
- Desktop and 390px mobile screenshots checked; no horizontal overflow or page errors observed.
- Admin PDF: all 606 questions loaded, 32 image instances loaded with no failures, 10 KaTeX instances and one HTML table rendered. Print button invoked printing; Chromium generated a readable, nonempty approximately 1.6 MB A4 PDF, 249 pages, with the separate answer section starting at page 180.
- All PDF pages inspected in contact sheets for layout; detailed first/answer-section and image/table samples reviewed. Initial dark-theme paper backgrounds and margins were identified and fixed with print tokens and page background. No empty pages found. Long shared passages repeat alongside their questions, increasing preview length; not optimized into a commercial booklet.
- Latest preview compilation succeeded.
- Before/after fingerprints match exactly: 635 total questions, 13 collections and 13 references. Existing publication statuses and contents were not changed. No database writes were performed by the pilot.

## Accuracy findings and limitations
- Every published record has an explanation and a key pointing to an existing populated option; reference associations are intact. Structural consistency does **not** certify correctness or official JAMB provenance.
- **Accounts question 2** (`9a88f06d-83db-4180-9ee3-afe64df2ea9c`): stored answer C is ₦97,500. Cost ₦150,000, proceeds ₦45,000 and gain ₦7,500 imply carrying amount ₦37,500 and accumulated depreciation **₦112,500 (A)**. Existing answer/explanation were not modified.
- **Accounts question 3** (`3519ce53-29b6-4b9f-8d79-7235416cb51c`): stored key A is Registered capital, but its explanation identifies Issued capital, which is option B. Flagged for review; left unchanged.
- Full subject-expert accuracy review against authoritative question papers/marking sources has not been completed. No authoritative sources were supplied. Do not sell this PDF as validated content.
- Actual native Save-as-PDF dialogs on users’ devices, Safari/iOS printing and physical printing were not tested; Chromium print invocation and PDF output were verified. No automatic-download claim is made.
- Results exist in memory only and refresh discards a session. No permanent history or high-stakes exam integrity is claimed. Stateless submitted session tokens can be resubmitted for feedback until expiry; server scoring ignores answers received more than 15 seconds after the deadline. Offline/very delayed automatic submissions cannot be reliably scored.
- Signed image URLs expire after one hour; reload PDF review if needed before printing. WAEC, subscriptions, payments and permanent attempts are outside this pilot.