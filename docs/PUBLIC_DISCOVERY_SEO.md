# Public discovery and SEO

## Public and private boundaries

Public discovery covers Home, accommodation/roommate catalogs and details, Past Questions and product details, Materials and product details, Store/exam packages and available Store product details, About, policy documents and FAQ.

Public queries use the `public_*` catalog views. These views run with visitor-scoped permissions and expose only approved, non-sensitive fields. Anonymous roles have no table-wide read grant on the underlying marketplace/catalog tables; only explicitly safe columns are readable. WhatsApp details are fetched only after an authenticated user chooses the contact action.

Checkout, purchases, profiles, notifications, transactions, wallets, learning history, novels/study content, administration and other account pages remain authenticated and use `noindex,nofollow` metadata. Unavailable or unapproved detail records also use `noindex,nofollow`.

## Metadata and sitemap

- `src/components/Seo.tsx` owns route titles, descriptions, canonical links, Open Graph/Twitter metadata and structured data.
- Canonical and sharing URLs use `https://www.campuslinkng.com` (the live Vercel deployment; `campuslinkng.com` redirects there).
- `scripts/generate-sitemap.ts` runs before development and production builds. It reads the same public catalog views and Store readiness function as the public pages, paginates large catalogs, and writes `public/sitemap.xml`.
- Sitemap `lastmod` values come only from each record's content timestamps. Static routes have no generated/current-date `lastmod`.
- `public/robots.txt` preserves crawler access and references the sitemap.

## Rendering limitation

CampusLink remains a React/Vite single-page app. JavaScript-executing crawlers, including Googlebot, can render the public pages and route metadata; this was exercised in the preview with a Googlebot user agent. The static `index.html` supplies accurate site-wide fallback metadata.

Server-rendered first paint and accurate per-URL previews for social crawlers that do not execute JavaScript require SSR. That is available through a separate [migration to Lovable's TanStack Start template](https://lovable.dev/blog/building-apps-using-tanstack-start); it was not required for this incremental public-discovery change and was not performed.

A publish is required before these changes appear on the public site. Google indexing and rankings still require post-publish Search Console monitoring and are not guaranteed.
