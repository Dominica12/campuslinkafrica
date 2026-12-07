export interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: string;
}

export const STATIC_PUBLIC_ENTRIES: SitemapEntry[] = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/listings', changefreq: 'daily', priority: '0.9' },
  { path: '/listings?tab=roommates', changefreq: 'daily', priority: '0.9' },
  { path: '/past-questions', changefreq: 'daily', priority: '0.9' },
  { path: '/materials', changefreq: 'daily', priority: '0.9' },
  { path: '/exam-prep', changefreq: 'weekly', priority: '0.9' },
  { path: '/exam-prep/jamb', changefreq: 'weekly', priority: '0.8' },
  { path: '/exam-prep/waec', changefreq: 'weekly', priority: '0.8' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/about?policy=terms', changefreq: 'monthly', priority: '0.4' },
  { path: '/about?policy=privacy', changefreq: 'monthly', priority: '0.4' },
  { path: '/about?policy=refund', changefreq: 'monthly', priority: '0.4' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
];

export function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export function validLastmod(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}

export function generateSitemap(entries: SitemapEntry[], baseUrl = 'https://campuslinkafrica.lovable.app') {
  const unique = new Map(entries.map(entry => [entry.path, entry]));
  const urls = [...unique.values()].map(entry => [
    '  <url>',
    `    <loc>${escapeXml(`${baseUrl}${entry.path}`)}</loc>`,
    validLastmod(entry.lastmod) ? `    <lastmod>${validLastmod(entry.lastmod)}</lastmod>` : null,
    entry.changefreq ? `    <changefreq>${entry.changefreq}</changefreq>` : null,
    entry.priority ? `    <priority>${entry.priority}</priority>` : null,
    '  </url>',
  ].filter(Boolean).join('\n'));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
