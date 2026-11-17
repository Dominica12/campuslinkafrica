import { describe, expect, it } from 'vitest';
import { clearRevealState, EMPTY_REVEAL, loadPracticeSession, loadRevealState, savePracticeSession, saveRevealState, selectPreviewCollections, type PracticeSession, type RevealState } from './jambPreview';

const fakeStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
    removeItem: (k: string) => { map.delete(k); },
  };
};

describe('theory/practical reveal state (session-only)', () => {
  it('defaults to hidden answers and no self-marks', () => {
    expect(loadRevealState(fakeStorage(), 'WAEC')).toEqual(EMPTY_REVEAL);
  });
  it('revealing theory does not reveal practical', () => {
    const storage = fakeStorage();
    saveRevealState(storage, 'WAEC', { theory: true, practical: false, marks: {} });
    const loaded = loadRevealState(storage, 'WAEC');
    expect(loaded.theory).toBe(true);
    expect(loaded.practical).toBe(false);
  });
  it('persists reveal status and self-marks across reloads of the same session', () => {
    const storage = fakeStorage();
    const state: RevealState = { theory: true, practical: true, marks: { q1: 'got', q2: 'partly' } };
    saveRevealState(storage, 'WAEC', state);
    expect(loadRevealState(storage, 'WAEC')).toEqual(state);
  });
  it('keeps JAMB and WAEC reveal state separate', () => {
    const storage = fakeStorage();
    saveRevealState(storage, 'WAEC', { theory: true, practical: false, marks: {} });
    expect(loadRevealState(storage, 'JAMB')).toEqual(EMPTY_REVEAL);
  });
  it('clearing resets the reveal status for a new practice', () => {
    const storage = fakeStorage();
    saveRevealState(storage, 'WAEC', { theory: true, practical: true, marks: { q1: 'got' } });
    clearRevealState(storage, 'WAEC');
    expect(loadRevealState(storage, 'WAEC')).toEqual(EMPTY_REVEAL);
  });
  it('survives corrupted stored values', () => {
    const storage = fakeStorage();
    storage.setItem('cl-preview-reveal-WAEC', '{not json');
    expect(loadRevealState(storage, 'WAEC')).toEqual(EMPTY_REVEAL);
  });
});

describe('activated JAMB practice years', () => {
  const rows = [
    { exam_type: 'JAMB', exam_year: 2025, status: 'published', count: 80 },
    { exam_type: 'JAMB', exam_year: 2026, status: 'published', count: 79 },
    { exam_type: 'JAMB', exam_year: 2026, status: 'draft', count: 40 },
    { exam_type: 'JAMB', exam_year: 2025, status: 'published', count: 0 },
    { exam_type: 'WAEC', exam_year: 2026, status: 'published', count: 40 },
  ];
  it('includes published nonempty 2025 collections only for 2025', () => {
    expect(selectPreviewCollections(rows, 2025)).toEqual([rows[0]]);
  });
  it('includes published nonempty 2026 collections only for 2026', () => {
    expect(selectPreviewCollections(rows, 2026)).toEqual([rows[1]]);
  });
});

describe('temporary practice persistence', () => {
  const state: PracticeSession = {
    data: { token: 'server-signed-token', deadline: 60000, collections: [], questions: [{ id: 'q1' }] as PracticeSession['data']['questions'], references: [], images: {} },
    result: null, answers: { q1: 'B' }, index: 0, year: 2026, selected: ['collection'], minutes: 1,
  };
  it('restores the same answers, navigation and original deadline after reload', () => {
    const storage = fakeStorage();
    savePracticeSession(storage, 'buyer', 'JAMB', state);
    expect(loadPracticeSession(storage, 'buyer', 'JAMB', 1000)).toEqual(state);
  });
  it('never restores another account or exam session', () => {
    const storage = fakeStorage();
    savePracticeSession(storage, 'buyer', 'JAMB', state);
    expect(loadPracticeSession(storage, 'other', 'JAMB', 1000)).toBeNull();
    expect(loadPracticeSession(storage, 'buyer', 'WAEC', 1000)).toBeNull();
  });
  it('discards expired signed sessions rather than resetting their timer', () => {
    const storage = fakeStorage();
    savePracticeSession(storage, 'buyer', 'JAMB', state);
    expect(loadPracticeSession(storage, 'buyer', 'JAMB', 60000 + 24 * 3600000)).toBeNull();
  });
  it('new practice clears the saved attempt', () => {
    const storage = fakeStorage();
    savePracticeSession(storage, 'buyer', 'JAMB', state);
    savePracticeSession(storage, 'buyer', 'JAMB', null);
    expect(loadPracticeSession(storage, 'buyer', 'JAMB', 1000)).toBeNull();
  });
});

import { jambSelectionError } from './jambPreview';
describe('JAMB four-subject rule', () => {
  it('accepts English plus three subjects', () => expect(jambSelectionError(['English 2025', 'Physics 2025', 'Chemistry 2025', 'Biology 2025'])).toBeNull());
  it('requires English', () => expect(jambSelectionError(['Maths', 'Physics', 'Chemistry', 'Biology'])).toMatch(/English/));
  it('rejects fewer than four', () => expect(jambSelectionError(['English', 'Physics', 'Chemistry'])).toMatch(/1 more/));
  it('rejects a fifth subject', () => expect(jambSelectionError(['English', 'Physics', 'Chemistry', 'Biology', 'Maths'])).toMatch(/Only 4/));
});
