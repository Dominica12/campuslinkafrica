import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';

export type PreviewCollection = { id: string; subject: string; count: number };
export type PreviewQuestion = Omit<Tables<'questions'>, 'correct_option' | 'explanation'> & { correct_option?: string; explanation?: string | null };
export type PreviewData = {
  collections: PreviewCollection[]; questions: PreviewQuestion[];
  references: Tables<'question_references'>[]; images: Record<string, string>;
  token?: string; deadline?: number; score?: number; total?: number;
  answers?: Record<string, string>; timedOut?: boolean;
};
export async function previewRequest(body: Record<string, unknown>): Promise<PreviewData> {
  const { data, error } = await supabase.functions.invoke('jamb-preview', { body });
  if (error || data?.error) throw new Error(data?.error || 'Could not load preview. Please try again.');
  return data as PreviewData;
}
export const secondsRemaining = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline - now) / 1000));
export const selectPreviewCollections = <T extends { exam_type: string; exam_year: number; status: string; count: number }>(rows: T[]) =>
  rows.filter(c => c.exam_type === 'JAMB' && c.exam_year === 2025 && c.status === 'published' && c.count > 0);
export const setPracticeAnswer = (answers: Record<string, string>, id: string, option: string) => ({ ...answers, [id]: option });