import { describe, expect, it } from 'vitest';
import { clearRevealState, EMPTY_REVEAL, loadRevealState, saveRevealState, type RevealState } from './jambPreview';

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
