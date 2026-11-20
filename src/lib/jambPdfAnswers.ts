import type { PreviewQuestion } from './jambPreview';

/** Resolve only the stored key against the same question, never infer an answer. */
export function pdfAnswer(question: PreviewQuestion) {
  const keys = { A: 'option_a', B: 'option_b', C: 'option_c', D: 'option_d', E: 'option_e' } as const;
  const option = question.correct_option;
  if (!option || !(option in keys)) return { option: null, text: null, needsReview: true };
  const text = question[keys[option as keyof typeof keys]];
  const present = !!text && (!!text.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() || /data-math=|<img\b/i.test(text));
  return { option, text: present ? text : null, needsReview: !present };
}
