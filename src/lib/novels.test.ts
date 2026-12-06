import { describe, it, expect } from 'vitest';
import { applicabilityLabel, canPublishNovel } from './novels';
describe('novel applicability', () => {
  it('labels each option', () => {
    expect(applicabilityLabel('JAMB')).toBe('JAMB');
    expect(applicabilityLabel('WAEC')).toBe('WAEC');
    expect(applicabilityLabel('BOTH')).toBe('JAMB & WAEC');
    expect(applicabilityLabel(null)).toBeNull();
  });
  it('requires applicability before publishing', () => {
    expect(canPublishNovel('published', null)).toBe(false);
    expect(canPublishNovel('published', 'BOTH')).toBe(true);
    expect(canPublishNovel('draft', null)).toBe(true);
  });
});
