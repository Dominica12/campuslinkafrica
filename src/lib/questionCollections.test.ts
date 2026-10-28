import { describe, expect, it } from 'vitest';
import { questionCollectionSchema } from './questionCollections';

describe('question collection fields', () => {
  it('requires a subject', () => {
    expect(questionCollectionSchema.safeParse({ subject: ' ', exam_type: 'JAMB', exam_year: '2026' }).success).toBe(false);
  });
  it('accepts JAMB and WAEC but not other exam types', () => {
    for (const exam_type of ['JAMB', 'WAEC']) {
      expect(questionCollectionSchema.safeParse({ subject: 'Mathematics', exam_type, exam_year: '2026' }).success).toBe(true);
    }
    expect(questionCollectionSchema.safeParse({ subject: 'Mathematics', exam_type: 'NECO', exam_year: '2026' }).success).toBe(false);
  });
  it('requires an exam year and saves it as an integer', () => {
    expect(questionCollectionSchema.safeParse({ subject: 'Mathematics', exam_type: 'WAEC', exam_year: '' }).success).toBe(false);
    expect(questionCollectionSchema.parse({ subject: ' Mathematics ', exam_type: 'WAEC', exam_year: '2026' })).toEqual({ subject: 'Mathematics', exam_type: 'WAEC', exam_year: 2026 });
  });
});