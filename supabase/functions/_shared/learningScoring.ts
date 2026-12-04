export type ObjectiveAnswer = { id: string; correct_option: string | null };
export type ObjectiveScore = {
  score: number;
  total: number;
  attempted: number;
  incorrect: number;
  percentage: number;
};

/** Trusted scoring shared by CBT and novel services; callers must supply server-loaded questions. */
export function scoreObjectiveAnswers<T extends ObjectiveAnswer>(questions: T[], answers: Record<string, string>): ObjectiveScore {
  const attempted = questions.filter(q => Object.prototype.hasOwnProperty.call(answers, q.id)).length;
  const score = questions.filter(q => answers[q.id] === q.correct_option).length;
  const total = questions.length;
  return {
    score,
    total,
    attempted,
    incorrect: attempted - score,
    percentage: total ? Math.round((score / total) * 10000) / 100 : 0,
  };
}
