import { describe, expect, it } from 'vitest';
import { generateSitemap, STATIC_PUBLIC_ENTRIES, validLastmod } from './sitemap';

describe('public sitemap', () => {
  it('includes public discovery pages and excludes account, payment and admin pages', () => {
    const paths = STATIC_PUBLIC_ENTRIES.map(entry => entry.path);
    expect(paths).toEqual(expect.arrayContaining(['/', '/listings', '/past-questions', '/materials', '/exam-prep', '/about', '/faq']));
    expect(paths.join(' ')).not.toMatch(/admin|profile|wallet|transactions|notifications|my-|progress|buy|exam-orders/);
  });

  it('escapes query strings and deduplicates URLs', () => {
    const xml = generateSitemap([{ path: '/listings?tab=roommates&school=A&B' }, { path: '/listings?tab=roommates&school=A&B' }]);
    expect(xml).toContain('<loc>https://campuslinkafrica.lovable.app/listings?tab=roommates&amp;school=A&amp;B</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(1);
  });

  it('uses real content dates rather than generation time', () => {
    expect(validLastmod('2026-12-07T12:00:00Z')).toBe('2026-12-07');
    expect(validLastmod(undefined)).toBeUndefined();
    expect(validLastmod('not-a-date')).toBeUndefined();
  });
});
