import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';

export type PreviewCollection = { id: string; subject: string; year?: number; count: number };
export type PreviewQuestion = Omit<Tables<'questions'>, 'correct_option' | 'explanation'> & { correct_option?: string; explanation?: string | null };
export type PreviewData = {
  collections: PreviewCollection[]; questions: PreviewQuestion[];
  references: Tables<'question_references'>[]; images: Record<string, string>;
  token?: string; deadline?: number; score?: number; total?: number;
  answers?: Record<string, string>; timedOut?: boolean;
  attemptId?: string; attempted?: number; incorrect?: number; percentage?: number;
  attempt?: Tables<'jamb_cbt_attempts'>;
};
export async function previewRequest(body: Record<string, unknown>): Promise<PreviewData> {
  const { data, error } = await supabase.functions.invoke('jamb-preview', { body });
  if (error || data?.error) {
    const response = error?.context;
    const details = response instanceof Response ? await response.json().catch(() => null) : null;
    throw new Error(data?.error || details?.error || 'Could not load preview. Please try again.');
  }
  return data as PreviewData;
}
export const secondsRemaining = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline - now) / 1000));
export const selectPreviewCollections = <T extends { exam_type: string; exam_year: number; status: string; count: number }>(rows: T[], year?: number) =>
  rows.filter(c => c.exam_type === 'JAMB' && (c.exam_year === 2025 || c.exam_year === 2026) && (year === undefined || c.exam_year === year) && c.status === 'published' && c.count > 0);
export const setPracticeAnswer = (answers: Record<string, string>, id: string, option: string) => ({ ...answers, [id]: option });

// Theory/Practical pen-and-paper self-assessment: reveal + self-mark state is session-only (no attempt tables).
export type RevealState = { theory: boolean; practical: boolean; marks: Record<string, string> };
export const EMPTY_REVEAL: RevealState = { theory: false, practical: false, marks: {} };
const revealKey = (exam: string) => `cl-preview-reveal-${exam}`;
type ReadStorage = Pick<Storage, 'getItem'>;
type WriteStorage = Pick<Storage, 'setItem' | 'removeItem'>;
export const loadRevealState = (storage: ReadStorage | undefined, exam: string): RevealState => {
  try {
    const raw = storage?.getItem(revealKey(exam));
    const value = raw ? JSON.parse(raw) : null;
    return {
      theory: !!value?.theory,
      practical: !!value?.practical,
      marks: value?.marks && typeof value.marks === 'object' ? value.marks : {},
    };
  } catch { return { ...EMPTY_REVEAL }; }
};
export const saveRevealState = (storage: WriteStorage | undefined, exam: string, state: RevealState) => {
  try { storage?.setItem(revealKey(exam), JSON.stringify(state)); } catch { /* session-only best effort */ }
};
export const clearRevealState = (storage: WriteStorage | undefined, exam: string) => {
  try { storage?.removeItem(revealKey(exam)); } catch { /* ignore */ }
};

export type PracticeSession = {
  data: PreviewData; result: PreviewData | null; answers: Record<string, string>;
  index: number; year: number | null; selected: string[]; minutes: number;
};
const practiceKey = (userId: string, exam: string) => `cl-practice-${userId}-${exam}`;
export const loadPracticeSession = (storage: ReadStorage, userId: string, exam: string, now = Date.now()): PracticeSession | null => {
  try {
    const raw = storage.getItem(practiceKey(userId, exam));
    const value = raw ? JSON.parse(raw) : null;
    if (!value?.data?.token || !Array.isArray(value.data.questions) || !value.data.questions.length ||
      typeof value.data.deadline !== 'number' || value.data.deadline + 24 * 3600000 <= now ||
      !value.answers || !Array.isArray(value.selected) || !Number.isInteger(value.index) ||
      value.index < 0 || value.index >= value.data.questions.length) return null;
    return value;
  } catch { return null; }
};
export const savePracticeSession = (storage: WriteStorage, userId: string, exam: string, state: PracticeSession | null) => {
  try {
    if (state) storage.setItem(practiceKey(userId, exam), JSON.stringify(state));
    else storage.removeItem(practiceKey(userId, exam));
  } catch { /* Session-only best effort; storage never authorises access. */ }
};

export const JAMB_SUBJECT_LIMIT = 4;
export const isEnglishSubject = (subject: string) => /\benglish\b|use of english/i.test(subject);
/** JAMB attempts need exactly four subjects, one of them English. Returns a reason or null when valid. */
export const jambSelectionError = (subjects: string[]): string | null => {
  if (!subjects.some(isEnglishSubject)) return 'Select English (compulsory).';
  if (subjects.length < JAMB_SUBJECT_LIMIT) return `Select ${JAMB_SUBJECT_LIMIT - subjects.length} more subject${JAMB_SUBJECT_LIMIT - subjects.length === 1 ? '' : 's'}.`;
  if (subjects.length > JAMB_SUBJECT_LIMIT) return `Only ${JAMB_SUBJECT_LIMIT} subjects are allowed per JAMB attempt.`;
  return null;
};
