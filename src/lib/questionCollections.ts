import { z } from 'zod';
import { isRichEmpty } from '@/lib/richText';

export const questionCollectionSchema = z.object({
  subject: z.string().trim().min(1, 'Enter a subject'),
  exam_type: z.enum(['JAMB', 'WAEC']),
  exam_year: z.coerce.number().int().min(1000).max(9999),
});

export const allCollectionFilters = { subject: 'all', exam_year: 'all', exam_type: 'all', status: 'all' };
export type CollectionFilters = typeof allCollectionFilters;
export function filterCollections<T extends { subject: string; exam_year: number; exam_type: string; status: string }>(rows: T[], filters: CollectionFilters): T[] {
  return rows.filter((row) =>
    (filters.subject === 'all' || row.subject === filters.subject) &&
    (filters.exam_year === 'all' || String(row.exam_year) === filters.exam_year) &&
    (filters.exam_type === 'all' || row.exam_type === filters.exam_type) &&
    (filters.status === 'all' || row.status === filters.status));
}

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

const opt = z.string().trim().max(2000);

export const QUESTION_TYPES = ['objective', 'theory', 'practical'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = { objective: 'Objective', theory: 'Theory', practical: 'Practical' };

export const questionSchema = z
  .object({
    question_type: z.enum(QUESTION_TYPES).default('objective'),
    body: z.string().trim().refine((v) => !isRichEmpty(v), 'Enter the question'),
    option_a: opt,
    option_b: opt,
    option_c: opt,
    option_d: opt,
    option_e: opt,
    correct_option: z.enum(OPTION_KEYS),
    explanation: z.string().trim().max(100000),
    reference_id: z.string().uuid().nullable(),
  })
  .superRefine((q, ctx) => {
    if (q.question_type !== 'objective') return;
    if (isRichEmpty(q.option_a)) ctx.addIssue({ code: 'custom', message: 'Option A is required', path: ['option_a'] });
    else if (isRichEmpty(q.option_b)) ctx.addIssue({ code: 'custom', message: 'Option B is required', path: ['option_b'] });
    else if (isRichEmpty(q[`option_${q.correct_option.toLowerCase()}` as 'option_a']))
      ctx.addIssue({ code: 'custom', message: 'The correct answer must be one of the filled options', path: ['correct_option'] });
  });

export const referenceSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title'),
  kind: z.enum(['passage', 'instruction', 'diagram', 'other']),
  content: z.string().trim().refine((v) => !isRichEmpty(v), 'Enter the reference content'),
});
