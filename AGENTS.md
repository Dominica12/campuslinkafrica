# Project rules

- Exam Prep orders change state only through backend functions (create, submit receipt, confirm, deliver, reject), and PDFs download only through the exam-download function after an access check, so a receipt upload or the browser alone can never grant access.
- Question Collections is a standalone admin module (collections → questions with A–E options, and shared references linked per question), independent of exam products/PDF files; legacy exam product/order tables stay only to preserve purchase history and download access.
- Question bank rich text is stored as sanitized HTML (DOMPurify) with equations as <span data-math="LaTeX"> rendered by KaTeX and images as private-bucket data-path references resolved to signed URLs at render time; always display it via RichTextView so legacy plain text and future CBT/PDF output render the same way.
- Answer options use one reusable AnswerOptionEditor with always-editable existing RichTextEditor instances and a ribbon visible only for the selected option; this preserves direct input, existing text columns and correct-option keys without duplicate editing infrastructure.
