import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';

export type PreviewCollection = { id: string; subject: string; year?: number; count: number };
export type PreviewQuestion = Omit<Tables<'questions'>, 'correct_option' | 'explanation'> & { correct_option?: string; explanation?: string | null };
export type PreviewData = {
  collections: PreviewCollection[]; questions: PreviewQuestion[];
  references: Tables<'question_references'>[]; images: Record<string, string>;
  token?: string; deadline?: number; score?: number; total?: number;
  answers?: Record<string, string>; timedOut?: boolean;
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
export const selectPreviewCollections = <T extends { exam_type: string; exam_year: number; status: string; count: number }>(rows: T[]) =>
  rows.filter(c => c.exam_type === 'JAMB' && c.exam_year === 2025 && c.status === 'published' && c.count > 0);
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
