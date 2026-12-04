import { describe, expect, it } from 'vitest';
import { novelQuestionError } from './novelContent';

const valid = { body: 'Question', option_a: 'A', option_b: 'B', option_c: 'C', option_d: 'D', correct_option: 'A', explanation: 'Because A is correct.', position: 1 };

describe('novel question integrity', () => {
  it('accepts four options, one key and an explanation', () => expect(novelQuestionError(valid)).toBeNull());
  it('requires every one of the four options', () => expect(novelQuestionError({ ...valid, option_d: '' })).toMatch(/four answer options/));
  it('requires a valid A–D correct answer', () => expect(novelQuestionError({ ...valid, correct_option: 'E' })).toMatch(/correct answer/));
  it('requires a clear explanation', () => expect(novelQuestionError({ ...valid, explanation: '<p></p>' })).toMatch(/explanation/));
});
