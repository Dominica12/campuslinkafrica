import { describe, expect, it } from 'vitest';
import type { PreviewQuestion } from './jambPreview';
import { pdfAnswer } from './jambPdfAnswers';
import { pdfKeysAllowed } from '../../supabase/functions/jamb-preview/pdfPolicy';

describe('stored JAMB PDF answers', () => {
  const question = { id: 'one', correct_option: 'C', option_a: 'Wrong', option_c: '<p>Stored answer</p>' } as PreviewQuestion;
  it('matches the stored key to the same question', () => {
    expect(pdfAnswer(question)).toEqual({ option: 'C', text: '<p>Stored answer</p>', needsReview: false });
    expect(pdfAnswer({ ...question, id: 'two', correct_option: 'A', option_a: 'Second answer' }).text).toBe('Second answer');
  });
  it('flags missing keys without guessing', () => expect(pdfAnswer({ ...question, correct_option: undefined }).needsReview).toBe(true));
  it('flags missing correct option text', () => expect(pdfAnswer({ ...question, option_c: '<p></p>' })).toEqual({ option: 'C', text: null, needsReview: true }));
  it('preserves rich image answers', () => expect(pdfAnswer({ ...question, option_c: '<img data-path="existing/image.png">' }).needsReview).toBe(false));
});
describe('PDF key access', () => {
  it('allows verified JAMB PDF buyers to read the booklet', () => expect(pdfKeysAllowed(true, false, 'all')).toBe(true));
  it('denies unverified customers answer review', () => expect(pdfKeysAllowed(false, false, 'all')).toBe(false));
  it('retains admin-only WAEC answer review', () => {
    expect(pdfKeysAllowed(false, false, 'answers')).toBe(false);
    expect(pdfKeysAllowed(false, true, 'answers')).toBe(true);
  });
});
