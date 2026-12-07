# Public discovery and SEO

## Public browsing
- Move Home, Listings and listing details, Past Questions, Materials and material details, Store and exam product pages, About and FAQ outside the login guard.
- Add public Past Question and Store product detail URLs; keep the existing purchase/checkout routes protected.
- Let visitors browse approved, available records and images without login. Add clear login/sign-up explanations only when they choose WhatsApp, Add, Upload, Buy, reporting, or other account actions.
- Return users to their intended page after authentication; preserve current credentials and registration flow.

## Privacy and data protection
- Add read-only public catalog views containing only approved fields. Remove anonymous direct access to underlying listing, past-question, material and review rows so phone numbers, owner IDs, file paths, payment data and private learning data are not exposed.
- Keep all existing authenticated/admin policies, protected downloads, payments, entitlements, dashboards and admin routes unchanged. Add noindex handling for private, authentication, admin and unavailable/unknown records.

## Search discovery
- Add route-specific titles, descriptions, canonical links, Open Graph/Twitter metadata and suitable Product/ItemList/Breadcrumb structured data using `https://campuslinkafrica.lovable.app`.
- Add a build-time sitemap generator covering static public pages and every currently eligible public listing/product/material/past-question URL, using the same availability filters as the public views. Omit private routes and use only content-specific timestamps for lastmod.
- Update robots.txt with the sitemap address while preserving its existing crawler rules. Improve image alternative text and internal links without redesigning pages.
- Retain React/Vite with client-rendered metadata for JS-executing crawlers; document that fully server-rendered first paint and per-URL social previews would require the separate TanStack Start migration.

## Verification
- Add focused tests for public URL inclusion/exclusion, sitemap filtering/escaping and authentication return destinations.
- Exercise signed-out browsing and protected actions, login return behavior, expired/unavailable records, public data permissions, robots/sitemap output, mobile navigation and existing authenticated purchase/admin entry points. Remove any temporary test records.
