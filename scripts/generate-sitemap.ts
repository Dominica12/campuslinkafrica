import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateSitemap, STATIC_PUBLIC_ENTRIES, type SitemapEntry } from './sitemap';

const BASE_URL = 'https://campuslinkafrica.lovable.app';
const PAGE_SIZE = 1000;

function environment() {
  const values: Record<string, string> = {};
  try {
    for (const line of readFileSync(resolve('.env'), 'utf8').split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match) values[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {
    // CI/publish environments may supply these values directly.
  }
  return { ...values, ...process.env };
}

async function fetchRows(table: string, select: string, filter?: string) {
  const env = environment();
  const endpoint = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint || !key) throw new Error('Public catalog configuration is unavailable');

  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const url = new URL(`${endpoint}/rest/v1/${table}`);
    url.searchParams.set('select', select);
    if (filter) {
      const [key, value] = filter.split('=');
      url.searchParams.set(key, value);
    }
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + PAGE_SIZE - 1}` },
    });
    if (!response.ok) throw new Error(`Could not read ${table}: ${response.status}`);
    const page = await response.json() as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

async function fetchReadyProducts() {
  const env = environment();
  const endpoint = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint || !key) throw new Error('Public catalog configuration is unavailable');
  const response = await fetch(`${endpoint}/rest/v1/rpc/store_ready_products`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!response.ok) throw new Error(`Could not read ready Store products: ${response.status}`);
  return new Set(await response.json() as string[]);
}

export async function dynamicEntries(): Promise<SitemapEntry[]> {
  const [listings, pastQuestions, materials, products, readyProducts] = await Promise.all([
    fetchRows('public_listings', 'id,created_at'),
    fetchRows('public_past_questions', 'id,created_at'),
    fetchRows('public_materials', 'id,created_at'),
    fetchRows('public_store_products', 'id,updated_at'),
    fetchReadyProducts(),
  ]);
  return [
    ...listings.map(row => ({ path: `/listings/${row.id}`, lastmod: row.created_at as string, changefreq: 'daily' as const, priority: '0.8' })),
    ...pastQuestions.map(row => ({ path: `/past-questions/${row.id}`, lastmod: row.created_at as string, changefreq: 'weekly' as const, priority: '0.7' })),
    ...materials.map(row => ({ path: `/materials/${row.id}`, lastmod: row.created_at as string, changefreq: 'weekly' as const, priority: '0.7' })),
    ...products.filter(row => readyProducts.has(row.id as string)).map(row => ({ path: `/store/${row.id}`, lastmod: row.updated_at as string, changefreq: 'weekly' as const, priority: '0.8' })),
  ];
}

async function main() {
  const dynamic = await dynamicEntries();
  const entries = [...STATIC_PUBLIC_ENTRIES, ...dynamic];
  writeFileSync(resolve('public/sitemap.xml'), generateSitemap(entries, BASE_URL));
  console.log(`sitemap.xml written (${entries.length} public entries)`);
}

if (process.argv[1]?.endsWith('generate-sitemap.ts')) {
  await main();
}
