import { describe, expect, it } from 'vitest';
import { allCollectionFilters, filterCollections, questionCollectionSchema, questionSchema } from './questionCollections';

describe('collection filters', () => {
  const rows = [
    { id: '1', subject: 'Mathematics', exam_year: 2024, exam_type: 'WAEC', status: 'published' },
    { id: '2', subject: 'English', exam_year: 2025, exam_type: 'JAMB', status: 'draft' },
    { id: '3', subject: 'Mathematics', exam_year: 2025, exam_type: 'WAEC', status: 'draft' },
  ];
  it('filters by subject', () => expect(filterCollections(rows, { ...allCollectionFilters, subject: 'Mathematics' }).map(r => r.id)).toEqual(['1', '3']));
  it('filters by examination year', () => expect(filterCollections(rows, { ...allCollectionFilters, exam_year: '2024' }).map(r => r.id)).toEqual(['1']));
  it('filters by examination type', () => expect(filterCollections(rows, { ...allCollectionFilters, exam_type: 'JAMB' }).map(r => r.id)).toEqual(['2']));
  it('maps Live to published and Draft to draft', () => {
    expect(filterCollections(rows, { ...allCollectionFilters, status: 'published' }).map(r => r.id)).toEqual(['1']);
    expect(filterCollections(rows, { ...allCollectionFilters, status: 'draft' }).map(r => r.id)).toEqual(['2', '3']);
  });
  it('combines all four filters without changing records', () => {
    const before = JSON.stringify(rows);
    expect(filterCollections(rows, { subject: 'Mathematics', exam_year: '2024', exam_type: 'WAEC', status: 'published' }).map(r => r.id)).toEqual(['1']);
    expect(JSON.stringify(rows)).toBe(before);
  });
  it('reset restores every collection', () => expect(filterCollections(rows, allCollectionFilters)).toEqual(rows));
});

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
    expect(questionSchema.safeParse({ ...q, option_a: '<p><br></p>' }).success).toBe(false);
  });
  it('rejects a correct answer pointing to an empty option', () => {
    expect(questionSchema.safeParse({ ...q, correct_option: 'E' }).success).toBe(false);
    expect(questionSchema.safeParse({ ...q, option_e: '<p>&nbsp;</p>', correct_option: 'E' }).success).toBe(false);
    expect(questionSchema.safeParse({ ...q, option_e: '5', correct_option: 'E' }).success).toBe(true);
  });
  it('preserves independently formatted A–E options and the correct option', () => {
    const options = { option_a: '<p><span data-math="234\\sqrt{2}">234\\sqrt{2}</span></p>',
      option_b: '<p>234<sup>2</sup></p>', option_c: '<p>234<sub>2</sub></p>',
      option_d: '<p><span data-math="\\frac{1}{2}">\\frac{1}{2}</span></p>',
      option_e: '<p><span data-math="x^{2}+y_{1}">x^{2}+y_{1}</span></p>' };
    const parsed = questionSchema.parse({ ...q, ...options, correct_option: 'D' });
    expect(parsed).toMatchObject({ ...options, correct_option: 'D' });
  });
});
describe('WAEC question types', () => {
  const base = { body: '<p>Q</p>', option_a: '', option_b: '', option_c: '', option_d: '', option_e: '', correct_option: 'A' as const, explanation: '', reference_id: null };
  it('theory saves without options', () => expect(questionSchema.safeParse({ ...base, question_type: 'theory' }).success).toBe(true));
  it('practical saves without options', () => expect(questionSchema.safeParse({ ...base, question_type: 'practical' }).success).toBe(true));
  it('objective still requires options A and B', () => expect(questionSchema.safeParse({ ...base, question_type: 'objective' }).success).toBe(false));
  it('missing type defaults to objective', () => expect(questionSchema.safeParse(base).success).toBe(false));
});
