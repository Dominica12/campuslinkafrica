import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type CbtAttempt = Tables<'jamb_cbt_attempts'>;
export type CbtAttemptSummary = Omit<CbtAttempt, 'question_results'>;
export type SubjectResult = { subject: string; score: number; total: number; attempted: number; incorrect: number; percentage: number };
export type LearningQuestionResult = {
  id: string;
  body: string;
  subject?: string;
  category?: string;
  position?: number;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
  option_e?: string | null;
  correct_option?: string | null;
  explanation?: string | null;
  selected_option?: string | null;
  is_correct?: boolean;
  reference?: { id: string; title: string; content: string; image_path?: string | null } | null;
};

export function progressStats(rows: Pick<CbtAttemptSummary, 'percentage' | 'completed_at'>[]) {
  const percentages = rows.map(r => Number(r.percentage));
  return {
    sessions: rows.length,
    average: rows.length ? Math.round(percentages.reduce((a, b) => a + b, 0) / rows.length * 100) / 100 : 0,
    highest: rows.length ? Math.max(...percentages) : 0,
    latest: rows.length ? rows.reduce((a, b) => Date.parse(a.completed_at) > Date.parse(b.completed_at) ? a : b).completed_at : null,
  };
}

export function aggregateSubjectResults(rows: Pick<CbtAttemptSummary, 'subject_results'>[]): SubjectResult[] {
  const groups = new Map<string, SubjectResult>();
  for (const row of rows) {
    const results = Array.isArray(row.subject_results) ? row.subject_results as unknown as SubjectResult[] : [];
    for (const result of results) {
      const current = groups.get(result.subject) ?? { subject: result.subject, score: 0, total: 0, attempted: 0, incorrect: 0, percentage: 0 };
      current.score += Number(result.score);
      current.total += Number(result.total);
      current.attempted += Number(result.attempted);
      current.incorrect += Number(result.incorrect);
      groups.set(result.subject, current);
    }
  }
  return [...groups.values()].map(r => ({ ...r, percentage: r.total ? Math.round(r.score / r.total * 10000) / 100 : 0 })).sort((a, b) => a.subject.localeCompare(b.subject));
}

export async function loadOwnCbtAttempts(userId: string, exam: 'JAMB' | 'WAEC' = 'JAMB'): Promise<CbtAttemptSummary[]> {
  const rows: CbtAttemptSummary[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('jamb_cbt_attempts')
      .select('id,session_id,user_id,exam,completed_at,subjects,total_questions,attempted_questions,correct_answers,incorrect_answers,score,percentage,subject_results,created_at')
      .eq('user_id', userId).eq('exam', exam).order('completed_at', { ascending: false }).range(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

export const formatLocalDate = (value: string) => new Date(value).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
export const formatLocalTime = (value: string) => new Date(value).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
