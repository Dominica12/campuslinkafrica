# Unified payment correction and refunds

## Inspection result

Existing receipt uploads, bank-detail dialogs, payment approval screens, notifications and refund screens can be reused. However, the complete request is not a small screen-only change:

- Marketplace purchases have refund requests, but no receipt correction or receipt audit history.
- Listing refund eligibility currently accepts a rejected listing with a receipt; that does not prove payment was independently verified.
- Receipt rejection can automatically enable a purchase refund when an admin checks “money received,” without separately recording a fulfilment issue.
- Purchase approval does not consistently set the separate payment-verification flag.
- Listing refunds support only requested, processing, refunded and failed; purchase refunds have more stages, but can skip approval.
- Exam orders have receipt uploads and event history, but no connected refund-request management.
- Refund notes are overwritten rather than retained as a complete action history.
- Completed purchase refunds revoke eligible access and reverse seller earnings, but are not explicitly annotated on the original buyer transaction.

**Implementation is paused under your instruction to stop before a substantial architectural change. No application code, database schema, payment records or stored receipts have been changed.** Only requirements and the task checklist were recorded.

## Proposed minimum safe implementation

### 1. Correct receipts without new orders
- Reuse the existing private receipt storage and upload controls for listings, purchases and exam orders.
- Add “Edit and Re-upload Receipt” for unverified submissions and correction requests, never for verified and fulfilled payments.
- Save replacements against the existing payment record, preserving old receipt paths, references, timestamps and reasons.
- Return corrected submissions to review and notify admins; retain student outcome notifications.

### 2. Restrict refund eligibility
- Require independently verified payment plus an admin-recorded fulfilment issue or authorised exception.
- Do not infer eligibility from a receipt upload, blurry receipt, rejection or suspected fraud.
- Enforce eligibility and duplicate prevention on the backend, not just by hiding buttons.
- Reuse existing bank-detail dialogs; add a required student refund reason and optional explanation.

### 3. Extend existing refund management
- Keep current listing and purchase refund records; do not replace or merge existing histories.
- Support requested → under review → approved → processing → refunded, with rejection and retained legacy failed records.
- Require a bank-transfer reference and explicit completed-transfer confirmation before completion.
- Show original payment status, reason, bank details and append-only action history.
- Extend the existing purchase-refund structure additively to reference exam orders for PDFs/CBT, using the same admin refund screen and rules rather than building a third refund system.

### 4. Preserve finances and access
- Leave wallet formulas and withdrawal workflows unchanged.
- Keep balances, revenue and access unchanged during refund requests/review/approval/processing.
- Annotate the original transaction only on completed refunds; retain existing completed-refund seller adjustments.
- Revoke applicable digital access only on completion, preserving authorised duplicate-payment exceptions.
- Preserve all existing orders, receipts, transactions and refunds; do not reset or modify historical eligibility to make it fit new rules.

## Technical scope

- Reuse `MyListings`, `MyPurchases`, `ExamOrders`, `AdminPayments`, `AdminExamOrders`, `AdminRefunds`, `PurchaseRefundsAdmin`, existing dialogs and `payment-proofs` storage.
- Use additive fields on existing payment/refund structures for verification, eligibility, receipt history, student reason and original-transaction refund annotations.
- Add one shared append-only payment audit structure only if existing exam events cannot safely represent all payment types; retain existing exam events unchanged.
- Extend existing RPCs and add focused receipt-correction RPCs, with owner/admin checks, row locking, protected status fields and duplicate safeguards.
- No new libraries, providers, payment methods, wallet infrastructure or Question Collection changes.
- Secure new fields against forged purchase inserts and owner listing updates; do not trust client-supplied verification or refund eligibility.

## Verification before completion

- Add concrete tests for correction permissions, verified eligibility, duplicate prevention, refund transitions and completion-only financial/access changes.
- Exercise student correction → admin review, verified fulfilment failure → bank-detail request → admin approval/processing/completion, and rejection without refunds.
- Use isolated temporary fixtures; never change existing user financial records for testing.
- Compare existing orders, transactions, withdrawals, refund records and financial values before/after, excluding only identified temporary fixtures.
- Report changed files/schema, migrations, test outcomes and any checks that remain unverified.

**No workflow tests have run yet because implementation is paused. Inspection confirmed 13 purchases, 27 transactions, 5 withdrawals, 4 listing refunds, 1 purchase refund and 2 exam orders; these were read only.**