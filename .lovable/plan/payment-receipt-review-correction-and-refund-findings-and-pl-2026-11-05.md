# Payment Receipt Review, Correction and Refund — Findings and Plan

Scope: past-question and study-material purchases only. Listings, exam orders, wallet, withdrawals, pricing, commissions and Question Collections stay as they are.

## 1. What already exists and can be reused
- **Admin reject dialog** (Payments page): it already has a reason dropdown, an explanation box, a "payment received" checkbox and a "duplicate" checkbox. It calls a protected backend action that stores the reason and category on the original purchase.
- **Re-upload receipt**: the student's "Edit and Re-upload Receipt" button replaces the receipt on the **same purchase**, sends it back for review and keeps the old receipt in the payment history. No new order is created.
- **Refund**: an admin "Authorise refund" step (the admin must confirm the payment was independently verified), the student's refund request with bank details, refund stages (requested → under review → approved → processing → refunded), and a check that refunds can only be marked completed with a confirmed bank transfer and its reference.
- **Payment history**: a log that cannot be edited records every receipt submission, replacement, verification change and refund step.
- **Notifications**: a notification is already sent when the verification status changes.
- **Money safeguards**: seller earnings and the transaction history are reversed only when a refund is actually completed. Rejecting a receipt or requesting a refund changes nothing.

## 2. What is missing or incomplete
1. The reason list is different from the one you asked for. Current reasons: Amount mismatch, Receipt unreadable, Payment not received, Duplicate payment, Fake or edited receipt, Other.
2. The explanation is optional. Only the reason category is required.
3. The admin cannot choose a **next action**. Every rejected receipt shows the student "Re-upload", and a refund needs a separate "Authorise refund" step.
4. The rejection notification is generic ("status is now rejected. Reason…"). It doesn't name the item, the admin's explanation or what the student should do next.
5. Students can't see the next step clearly on the purchase card in My Purchases.

## 3. How it fits the current setup
The admin dialog will get one new **Next action** choice: Re-upload, Refund, or both. Both is only allowed when the admin explicitly ticks a confirmation box.
- **Re-upload**: the purchase is rejected and the student sees only "Re-upload Receipt" on that purchase. The existing correction flow is reused.
- **Refund**: refunds use the existing authorise step, so the admin must confirm the money was actually received. For "Duplicate payment" the confirmation reads "I verified a second payment was received". The student sees only "Request Refund", which opens the existing bank-details form and refund tracking.
- **Both**: both buttons appear. Whichever the student uses first closes the other. Re-uploading clears the refund option, and an active refund blocks re-uploading. The backend already enforces the second part.

## 4. Database and backend changes (small, additive)
- Add one column to purchases: `next_action` (text, can be empty, allowed values: reupload / refund / both). Existing rows stay empty and behave as they do today.
- Update the existing reject action so that it:
  - requires an explanation
  - saves the next action
  - when refund is chosen, also sets refund eligibility, but only if payment received is confirmed (this reuses the authorise logic)
  - sends one clear notification with the item name, reason, explanation and next step
  - adds an audit entry
- Update the existing re-upload action to clear `next_action` when a new receipt is submitted.
- The student's buttons will follow the saved next action. Older rejections with no next action will still show Re-upload, as they do now.
- No new tables, libraries or refund system.

## 5. Risks and how they are handled
- **Refund without real payment**: the refund option requires the admin to confirm the payment was received, and duplicates need confirmation of a second payment.
- **Duplicate orders**: re-uploading only ever updates the original purchase.
- **Wallet or earnings changes**: rejecting a receipt or requesting a refund changes no money figures. Reversals happen only after a confirmed completed transfer, as they do today.
- **Both actions at once**: needs the explicit tick, and the backend blocks running them together.
- **Duplicate notifications**: the existing generic status notification will be skipped for this path, so the student gets only the detailed one.

## 6. Implementation steps
1. Make the small database change and update the two backend actions.
2. Update the admin reject dialog: the new reason list, a required explanation, the Next action choice, and confirmation for refund/both.
3. Update the student's purchase card: show the reason, the explanation and only the allowed button(s).
4. Update the shared rules helper and its tests: which buttons appear for each next action, and that a duplicate with no confirmed payment doesn't allow a refund.

## 7. Testing
- Unit tests for the button rules.
- Live checks with a temporary purchase:
  - reject with re-upload, then re-upload: the same purchase is reused and the history is kept
  - reject with refund, then request a refund and move it through the stages
  - refund without confirmation is blocked
  - both actions are offered, and the second is closed once one is used
  - notification wording
- Check that wallet, earnings and transaction totals are the same before and after, then remove the test data.

Note: exam orders and listings already use their own correction and refund flows. They are not changed here.
