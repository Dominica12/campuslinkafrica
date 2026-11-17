# JAMB PDF package only

- Make the existing ₦1,000 JAMB PDF package available when published JAMB questions exist. Keep WAEC file readiness unchanged.
- Reuse the existing PDF page and formatting, grouping current published collections by examination year and subject. Fetch fresh content whenever opened; no copied bank, stored duplicate PDFs, or question edits.
- Add Preview, Download and Print access through My Purchases after approved payment and valid delivery entitlement. Preserve the existing browser Print / Save as PDF generation method; Download opens that method rather than introducing a second PDF generator.
- Keep CBT permissions and pages unchanged. Check JAMB PDF entitlement on the protected service for every PDF request; pending/rejected payments and CBT-only customers remain blocked. Preserve existing admin PDF review and legacy access.
- Test payment states and access isolation, published 2025/2026 grouping, content completeness, and print output. Remove only isolated test records and report any unverified native print checks.

## Technical change
Narrowly update existing readiness and payment-confirmation functions so JAMB PDF readiness depends on published questions rather than uploaded files. Add a protected JAMB PDF access check using existing orders/entitlements and extend the existing preview service with a JAMB-package-only request. No tables or question records are changed. The existing admin/WAEC preview remains separate.