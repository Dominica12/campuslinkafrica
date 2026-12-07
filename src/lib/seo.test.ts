import { describe, expect, it } from 'vitest';
import { absoluteSiteUrl, breadcrumbSchema, productSchema, safeReturnTo, truncateDescription } from '@/lib/seo';
import { intendedDestination } from '@/lib/authNavigation';

 describe('public SEO and authentication destinations', () => {
  it('uses the CampusLink public domain for canonical URLs', () => {
    expect(absoluteSiteUrl('/listings/example')).toBe('https://campuslinkafrica.lovable.app/listings/example');
  });

  it('accepts only internal post-login destinations', () => {
    expect(safeReturnTo('/materials/abc?buy=true')).toBe('/materials/abc?buy=true');
    expect(safeReturnTo('https://example.com/steal')).toBe('/');
    expect(safeReturnTo('//example.com/steal')).toBe('/');
  });

  it('restores the intended page from authentication state or email return query', () => {
    expect(intendedDestination({ from: '/buy/123' })).toBe('/buy/123');
    expect(intendedDestination(null, '?returnTo=%2Fmaterials%2Fabc')).toBe('/materials/abc');
  });

  it('marks product offers in naira and builds self-referencing breadcrumbs', () => {
    const product = productSchema({ name: 'CSC 101', description: 'Approved questions', path: '/past-questions/123', price: 1000 });
    expect(product.offers).toMatchObject({ priceCurrency: 'NGN', price: 1000, url: 'https://campuslinkafrica.lovable.app/past-questions/123' });
    expect(breadcrumbSchema([{ name: 'Home', path: '/' }]).itemListElement[0].item).toBe('https://campuslinkafrica.lovable.app/');
  });

  it('keeps metadata descriptions concise', () => {
    expect(truncateDescription('word '.repeat(60)).length).toBeLessThanOrEqual(155);
  });
});
