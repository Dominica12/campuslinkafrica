import { describe, expect, it } from 'vitest';
import { searchFaq } from './faq';
const ids = (query: string) => searchFaq(query).flatMap(category => category.questions.map(question => question.id));
describe('FAQ keyword search', () => {
  it.each([
    ['withdraw money', 'withdraw'],
    ['buy past questions', 'buy-pq'],
    ['download PDF', 'download-pq'],
    ['upload material', 'upload-material'],
  ])('finds relevant help for %s', (query, id) => { expect(ids(query)).toContain(id); });
  it('handles case and punctuation', () => { expect(ids('WITHDRAW money?')).toContain('withdraw'); });
  it('returns no unrelated questions for an unknown keyword', () => { expect(searchFaq('unfindablexyz')).toEqual([]); });
  it('requires all significant search words', () => { expect(searchFaq('withdraw unfindablexyz')).toEqual([]); });
});
