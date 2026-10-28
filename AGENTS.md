# Project rules

- Exam Prep orders change state only through backend functions (create, submit receipt, confirm, deliver, reject), and PDFs download only through the exam-download function after an access check, so a receipt upload or the browser alone can never grant access.
- Question collections use their own metadata-only table and a focused form/list within the existing admin exam-products page, reusing role checks and UI controls to avoid coupling collections to paid products or PDF files.
