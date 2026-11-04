import { describe, expect, it } from 'vitest';
import { secondsRemaining, selectPreviewCollections, setPracticeAnswer } from './jambPreview';
describe('JAMB 2025 pilot rules', () => {
  it('includes only published nonempty JAMB 2025 collections', () => {
    const good = { exam_type: 'JAMB', exam_year: 2025, status: 'published', count: 80 };
    expect(selectPreviewCollections([good, { ...good, status: 'draft' }, { ...good, count: 0 }, { ...good, exam_type: 'WAEC' }, { ...good, exam_year: 2026 }])).toEqual([good]);
  });
  it('allows changing one answer without transferring other answers', () => {
    const original = { q1: 'A', q2: 'B' };
    expect(setPracticeAnswer(original, 'q1', 'E')).toEqual({ q1: 'E', q2: 'B' });
    expect(original.q1).toBe('A');
  });
  it('counts down to zero at expiry and never below zero', () => {
    expect(secondsRemaining(60000, 1000)).toBe(59);
    expect(secondsRemaining(60000, 60000)).toBe(0);
    expect(secondsRemaining(60000, 61000)).toBe(0);
  });
});