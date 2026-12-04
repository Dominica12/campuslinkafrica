import { normalizeRich } from '@/lib/richText';

export type NovelQuestionInput = {
  body: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string;
  position: number;
};

export function novelQuestionError(form: NovelQuestionInput): string | null {
  if (!normalizeRich(form.body)) return 'Enter the question.';
  if (['option_a', 'option_b', 'option_c', 'option_d'].some(key => !normalizeRich(form[key as keyof NovelQuestionInput] as string))) return 'All four answer options (A–D) are required.';
  if (!['A', 'B', 'C', 'D'].includes(form.correct_option)) return 'Select one correct answer from A–D.';
  if (!normalizeRich(form.explanation)) return 'Add a clear explanation for the answer.';
  if (!Number.isInteger(form.position) || form.position < 1) return 'Enter a valid question position.';
  return null;
}
