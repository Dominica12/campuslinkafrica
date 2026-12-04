import { useCallback, useEffect, useState } from 'react';
import { BookOpenCheck, RotateCcw, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';
import { formatLocalDate, formatLocalTime, type LearningQuestionResult } from '@/lib/learningProgress';
import { loadOwnNovelAttempts, NOVEL_CATEGORIES, novelQuizRequest, type NovelQuizAttempt, type NovelQuizResponse } from '@/lib/novelQuiz';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PreviewRich } from '@/components/PreviewQuestionContent';
import AttemptReviewDialog, { type AttemptReviewData } from '@/components/AttemptReviewDialog';

type Chapter = Tables<'jamb_novel_chapters'>;
type HistoryRow = Omit<NovelQuizAttempt, 'question_results'>;

export default function NovelPractice({ novel, chapters }: { novel: Tables<'jamb_novels'>; chapters: Chapter[] }) {
  const { user } = useAuth();
  const [scope, setScope] = useState('mixed');
  const [quiz, setQuiz] = useState<NovelQuizResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [review, setReview] = useState<AttemptReviewData | null>(null);
  const published = novel.status === 'published';

  const loadHistory = useCallback(async () => {
    if (!user) return;
    try { setHistory(await loadOwnNovelAttempts(user.id, novel.id)); }
    catch (e) { setError(toUserMessage(e)); }
  }, [user?.id, novel.id]);
  useEffect(() => { void loadHistory(); }, [loadHistory]);

  const start = async (chosen = scope) => {
    setBusy(true); setError(''); setQuiz(null); setAnswers({});
    try {
      const data = await novelQuizRequest({ action: 'start', novelId: novel.id, ...(chosen === 'mixed' ? {} : { chapterId: chosen }) });
      setQuiz(data);
    } catch (e) { setError(toUserMessage(e)); }
    finally { setBusy(false); }
  };
  const submit = async () => {
    if (!quiz?.token || busy) return;
    if (quiz.questions.some(q => !answers[q.id])) { setError('Answer every question before submitting.'); return; }
    setBusy(true); setError('');
    try {
      const data = await novelQuizRequest({ action: 'submit', token: quiz.token, answers });
      const completed = { ...quiz, ...data };
      setQuiz(completed);
      await loadHistory();
      if (data.attempt) showSavedReview(data.attempt, data);
    } catch (e) { setError(toUserMessage(e)); }
    finally { setBusy(false); }
  };
  const showSavedReview = (attempt: NovelQuizAttempt, data: NovelQuizResponse) => {
    setReview({ title: `${attempt.novel_title} — ${attempt.chapter_title ?? 'Mixed quiz'}`, completedAt: attempt.completed_at, score: attempt.score, total: attempt.total_questions, percentage: Number(attempt.percentage), questions: (data.questions ?? []) as LearningQuestionResult[], images: data.images });
    setReviewOpen(true);
  };
  const openReview = async (id: string) => {
    setReviewOpen(true); setReviewLoading(true); setReview(null);
    try {
      const data = await novelQuizRequest({ action: 'result', attemptId: id });
      if (!data.attempt) throw new Error('Saved quiz result is unavailable.');
      showSavedReview(data.attempt, data);
    } catch (e) { setError(toUserMessage(e)); setReviewOpen(false); }
    finally { setReviewLoading(false); }
  };
  const completed = !!quiz?.attempt;

  return <div className="space-y-6">
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><BookOpenCheck className="h-5 w-5 text-primary" />Novel Practice Questions</h2>
      <p className="mt-1 text-sm text-muted-foreground">Choose a chapter or mixed revision. Answers and explanations appear only after submission.</p>
      {!published ? <p className="mt-4 text-sm text-muted-foreground">Practice is available after the novel and its questions are published.</p> : !quiz ? <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm font-medium">Question scope<Select value={scope} onValueChange={setScope}><SelectTrigger className="mt-1" aria-label="Question scope"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="mixed">Mixed questions — entire novel</SelectItem>{chapters.map(c => <SelectItem key={c.id} value={c.id}>Chapter {c.position}: {c.title}</SelectItem>)}</SelectContent></Select></label>
        <Button disabled={busy} onClick={() => void start()}>{busy ? 'Preparing…' : 'Start quiz'}</Button>
      </div> : null}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </section>

    {quiz && !completed && <section className="space-y-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{quiz.chapter ? `Chapter quiz: ${quiz.chapter.title}` : 'Mixed novel revision'}</h3><Badge variant="outline">{Object.keys(answers).length}/{quiz.questions.length} answered</Badge></div>
      {quiz.questions.map((q, index) => <article key={q.id} className="rounded-xl border border-border bg-card p-4"><div className="mb-3 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-primary">Question {index + 1}</span><Badge variant="secondary">{NOVEL_CATEGORIES.find(([key]) => key === q.category)?.[1] ?? q.category}</Badge><Badge variant="outline" className="capitalize">{q.difficulty}</Badge></div><PreviewRich value={q.body} images={quiz.images} /><div className="mt-4 space-y-2" role="radiogroup" aria-label={`Question ${index + 1} options`}>{(['A', 'B', 'C', 'D'] as const).map(key => { const value = q[`option_${key.toLowerCase()}` as 'option_a']; return <label key={key} className={`flex items-start gap-3 rounded-lg border p-3 ${answers[q.id] === key ? 'border-primary bg-muted' : 'border-border'}`}><input type="radio" className="mt-1" name={q.id} aria-label={`Question ${index + 1}, option ${key}`} checked={answers[q.id] === key} onChange={() => setAnswers(a => ({ ...a, [q.id]: key }))} /><span className="font-semibold">{key}.</span><div className="min-w-0 flex-1"><PreviewRich value={value} images={quiz.images} /></div></label>; })}</div></article>)}
      <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void submit()}><Send className="mr-1 h-4 w-4" />{busy ? 'Submitting…' : 'Submit answers'}</Button><Button variant="outline" disabled={busy} onClick={() => { setQuiz(null); setAnswers({}); setError(''); }}>Cancel quiz</Button></div>
    </section>}

    {quiz?.attempt && <section className="rounded-xl border border-border bg-card p-5 text-center"><p className="text-sm text-muted-foreground">Quiz complete</p><p className="mt-2 text-3xl font-bold text-primary">{quiz.attempt.score}/{quiz.attempt.total_questions}</p><p className="mt-1 text-lg font-semibold">{Number(quiz.attempt.percentage)}%</p><div className="mt-3 flex justify-center gap-4 text-sm"><span className="text-success">{quiz.attempt.correct_answers} correct</span><span className="text-destructive">{quiz.attempt.incorrect_answers} incorrect</span></div><div className="mt-5 flex flex-wrap justify-center gap-2"><Button variant="outline" onClick={() => { if (quiz.attempt) showSavedReview(quiz.attempt, quiz); }}>Review answers</Button><Button onClick={() => void start(quiz.attempt?.chapter_id ?? 'mixed')}><RotateCcw className="mr-1 h-4 w-4" />Retry</Button></div></section>}

    <section className="overflow-hidden rounded-xl border border-border bg-card p-4"><h2 className="text-lg font-semibold">Novel quiz history</h2><p className="mt-1 text-sm text-muted-foreground">These results stay within the novel study centre and are separate from JAMB CBT My Progress.</p>{history.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No completed novel quizzes yet.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="p-2">Date</th><th className="p-2">Time</th><th className="p-2">Scope</th><th className="p-2">Score</th><th className="p-2">Percentage</th><th className="p-2" aria-label="Review action" /></tr></thead><tbody>{history.map(row => <tr key={row.id} className="border-b border-border last:border-0"><td className="p-2">{formatLocalDate(row.completed_at)}</td><td className="p-2">{formatLocalTime(row.completed_at)}</td><td className="p-2">{row.chapter_title ?? 'Mixed questions'}</td><td className="p-2">{row.score}/{row.total_questions}</td><td className="p-2">{Number(row.percentage)}%</td><td className="p-2"><Button size="sm" variant="outline" onClick={() => void openReview(row.id)}>Review</Button></td></tr>)}</tbody></table></div>}</section>
    <AttemptReviewDialog open={reviewOpen} onOpenChange={setReviewOpen} loading={reviewLoading} data={review} />
  </div>;
}
