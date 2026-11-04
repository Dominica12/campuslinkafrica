# WAEC Objective, Theory and Practical — coordinated two-stage plan

## What exists today (inspected)
- Admin question screen: one editor for objective questions (rich-text question, A–E options via the shared option editor, correct answer, explanation, optional reference).
- Questions are stored in a single questions table that **requires** options A and B and a correct answer (A–E) on every row. Theory/Practical questions have neither, so they cannot be saved without a database change.
- JAMB practice and the admin PDF preview run through a protected preview function that only serves published JAMB 2025 collections and withholds answers until submission.

## Database change needing your approval
Add one field and relax two rules on the existing questions table — no new tables, no data rewritten:
1. New "question type" field: Objective / Theory / Practical, defaulting to Objective. Every existing question (all JAMB) automatically reads as Objective; nothing is converted.
2. Options A/B and correct answer become required **only for Objective** questions (enforced by a rule tied to the type). Theory/Practical store question + explanation only.
This removes a "must not be empty" rule, which is flagged as a structural change — approving this plan approves it. Existing rows still satisfy the new rule.

## Stage 1 — Admin WAEC Question Collection
- In WAEC collections only, add a "Question Type" dropdown at the top of the question form (Objective by default each time the form opens).
- Objective: the current editor, unchanged.
- Theory / Practical: same screen, only Question and Explanation using the existing rich-text editor (formatting ribbon, equations, symbols, images, tables, normal text by default).
- Switching type keeps typed content in memory (options are hidden, not cleared); saving a Theory/Practical question does not store options.
- Editing reopens with the saved type. Saved list shows a type badge and hides options for Theory/Practical.
- JAMB collections show no dropdown and behave exactly as now.

## Stage 2 — Student WAEC practice and PDF
- Extend the existing preview function with an exam selector (JAMB stays the default and unchanged) to serve published WAEC collections, still answer-withheld until submit, signed temporary sessions, no attempt history.
- Practice screen (reuse the JAMB practice screen with exam choice):
  - Objective: existing A–E answering and automatic scoring.
  - Theory / Practical: question shown (images, formulas, tables) with a written-answer box; after submit, the model explanation is shown beside the student's answer for **self-assessment** (student ticks "I got it / partly / missed"); these are not auto-scored and are reported separately from the objective score. Answers live only in the browser session.
- PDF: reuse the existing print-preview page for WAEC, sections ordered Objective, Theory, Practical, with answer lines for written questions and a separate answers/explanations section. Stays admin-only and labelled "practice preview", not a paid product.

## Not changed
JAMB questions/data, JAMB practice behaviour, payments, orders, products, legacy exam downloads, auth, navigation, wallets.

## Testing
- Unit tests: question validation per type (objective requires A/B + answer; theory/practical don't).
- Browser: WAEC collection defaults to Objective; Theory/Practical show only two fields with working ribbon; save + reopen each type; switch types without losing text; JAMB collection editor unchanged.
- Practice: WAEC session mixes types correctly, answers hidden before submit, self-assessment shown after; JAMB session still works.
- PDF preview renders all three sections.
- Confirm JAMB question counts unchanged before/after; remove temporary test questions. Any untested step will be reported.

## Technical details
- Migration: `ALTER TABLE questions ADD COLUMN question_type text NOT NULL DEFAULT 'objective' CHECK (in objective/theory/practical)`; `DROP NOT NULL` on option_a, option_b, correct_option; replace their checks with one `CHECK (question_type <> 'objective' OR (option_a/option_b non-blank AND correct_option IN A–E))`.
- Files: `AdminCollectionQuestions.tsx`, `lib/questionCollections.ts` (+test), `supabase/functions/jamb-preview` (exam param, type-aware payload/scoring), `JambPractice.tsx`, `JambPdfPreview.tsx`, `PreviewQuestionContent.tsx`; routes for WAEC reuse the same pages via a query parameter.
