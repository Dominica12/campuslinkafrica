# Project rules

- Exam Prep orders change state only through backend functions (create, submit receipt, confirm, deliver, reject), and PDFs download only through the exam-download function after an access check, so a receipt upload or the browser alone can never grant access.
- Question Collections is a standalone admin module (collections → questions with A–E options, and shared references linked per question), independent of exam products/PDF files; legacy exam product/order tables stay only to preserve purchase history and download access.
