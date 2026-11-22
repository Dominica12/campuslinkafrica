# Section illustrations

Add small, matching illustrations to the top of six main sections. Layout, cards, buttons and everything else stay as they are.

## Where they go
- **Home**: students around a campus building with a location pin
- **Store (Exam Prep)**: a laptop showing an exam screen next to a stack of books
- **Store packages**: a small icon on each card
  - JAMB CBT: a computer with a timer
  - WAEC CBT: a computer with a checklist
  - JAMB PDF: a document with a "J" badge
  - WAEC PDF: a document with a "W" badge
- **Past Questions**: an open booklet with a pencil
- **Listings**: a small house with a key, plus roommate figures
- **Materials**: notes, a folder and a lightbulb

## Style
- One flat, modern line style everywhere, using the deep green from the header plus the logo's blue and gold.
- Top-of-section images: at most about 120px tall on phones and 160px on desktop. They sit to the side of or above the page title and never cover text.
- Package icons: about 48px.
- Each file is a tiny vector drawing (roughly 2–6 KB each), built into the app. No photos and no animation.
- The colours change for dark mode, so text stays easy to read in both themes.
- Decorative only: screen readers skip them.

## Not changing
How pages work, the Store's purchase rules, the admin pages, the navigation bars and the existing spacing.

## Checks
Look at each page on a phone and on a desktop, in light and dark themes. Confirm there's no sideways scrolling, text is still readable and pages load just as fast.

## Technical details
- Inline React SVG components in `src/components/illustrations/`, coloured with design-token CSS variables (`--header`, `--primary`, `--secondary`) so they follow the theme. No new libraries and no uploaded assets.
- A shared `SectionIllustration` wrapper sets size and responsive classes and adds `aria-hidden`.
- Pages touched (presentation only): `Index.tsx`, `ExamPrep.tsx`, `PastQuestions.tsx`, `Listings.tsx`, `Materials.tsx`.
