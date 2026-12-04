import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type NovelQuestion = {
  id: string; novel_id: string; chapter_id: string | null; category: string; difficulty: string;
  body: string; option_a: string; option_b: string; option_c: string; option_d: string;
  position: number; correct_option?: string; explanation?: string | null;
  selected_option?: string | null; is_correct?: boolean;
};
export type NovelQuizAttempt = Tables<'jamb_novel_quiz_attempts'>;
export type NovelQuizResponse = {
  novel?: { id: string; slug: string; title: string; exam_year: number; author: string | null; status: string };
  chapter?: { id: string; novel_id: string; title: string; position: number; status: string } | null;
  questions: NovelQuestion[];
  token?: string;
  sessionId?: string;
  images: Record<string, string>;
  coverUrl?: string | null;
  answers?: Record<string, string>;
  score?: number; total?: number; attempted?: number; incorrect?: number; percentage?: number;
  attemptId?: string;
  attempt?: NovelQuizAttempt;
};

export async function novelQuizRequest(body: Record<string, unknown>): Promise<NovelQuizResponse> {
  const { data, error } = await supabase.functions.invoke('novel-quiz', { body });
  if (error || data?.error) {
    const response = error?.context;
    const details = response instanceof Response ? await response.json().catch(() => null) : null;
    throw new Error(data?.error || details?.error || 'Could not load novel practice. Please try again.');
  }
  return data as NovelQuizResponse;
}

export async function loadOwnNovelAttempts(userId: string, novelId: string) {
  const rows: Omit<NovelQuizAttempt, 'question_results'>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('jamb_novel_quiz_attempts')
      .select('id,session_id,user_id,novel_id,chapter_id,novel_title,chapter_title,quiz_scope,completed_at,total_questions,correct_answers,incorrect_answers,score,percentage,created_at')
      .eq('user_id', userId).eq('novel_id', novelId).order('completed_at', { ascending: false }).range(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

export const NOVEL_CATEGORIES = [
  ['plot_events', 'Plot and events'], ['characters_relationships', 'Characters and relationships'],
  ['setting', 'Setting'], ['themes_lessons', 'Themes and lessons'],
  ['vocabulary_expressions', 'Vocabulary and expressions'], ['literary_interpretation', 'Literary interpretation'],
  ['general_revision', 'General novel revision'],
] as const;
