import { z } from 'zod';
import { isRichEmpty } from '@/lib/richText';

export const questionCollectionSchema = z.object({
  subject: z.string().trim().min(1, 'Enter a subject'),
  exam_type: z.enum(['JAMB', 'WAEC']),
  exam_year: z.coerce.number().int().min(1000).max(9999),
});

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

const opt = z.string().trim().max(2000);

export const questionSchema = z
  .object({
    body: z.string().trim().refine((v) => !isRichEmpty(v), 'Enter the question'),
    option_a: opt.refine((v) => !isRichEmpty(v), 'Option A is required'),
    option_b: opt.refine((v) => !isRichEmpty(v), 'Option B is required'),
    option_c: opt,
    option_d: opt,
    option_e: opt,
    correct_option: z.enum(OPTION_KEYS),
    explanation: z.string().trim().max(100000),
    reference_id: z.string().uuid().nullable(),
  })
  .refine((q) => !isRichEmpty(q[`option_${q.correct_option.toLowerCase()}` as 'option_a']), {
    message: 'The correct answer must be one of the filled options',
    path: ['correct_option'],
  });

export const referenceSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title'),
  kind: z.enum(['passage', 'instruction', 'diagram', 'other']),
  content: z.string().trim().refine((v) => !isRichEmpty(v), 'Enter the reference content'),
});
