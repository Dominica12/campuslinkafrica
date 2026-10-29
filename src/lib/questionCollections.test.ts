import { describe, expect, it } from 'vitest';
import { questionCollectionSchema, questionSchema } from './questionCollections';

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

const q = { body: 'What is 2+2?', option_a: '3', option_b: '4', option_c: '', option_d: '', option_e: '', correct_option: 'B', explanation: '', reference_id: null };
describe('question entry', () => {
  it('requires options A and B', () => {
    expect(questionSchema.safeParse({ ...q, option_b: '' }).success).toBe(false);
  });
  it('rejects a correct answer pointing to an empty option', () => {
    expect(questionSchema.safeParse({ ...q, correct_option: 'E' }).success).toBe(false);
    expect(questionSchema.safeParse({ ...q, option_e: '5', correct_option: 'E' }).success).toBe(true);
  });
});