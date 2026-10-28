import { z } from 'zod';

export const questionCollectionSchema = z.object({
  subject: z.string().trim().min(1, 'Enter a subject'),
  exam_type: z.enum(['JAMB', 'WAEC']),
  exam_year: z.coerce.number().int().min(1000).max(9999),
});