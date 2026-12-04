import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PreviewRich } from '@/components/PreviewQuestionContent';
import type { LearningQuestionResult } from '@/lib/learningProgress';

export type AttemptReviewData = {
  title: string;
  completedAt: string;
  score: number;
  total: number;
  percentage: number;
  questions: LearningQuestionResult[];
  images: Record<string, string>;
};

export default function AttemptReviewDialog({ open, onOpenChange, loading, data }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  data: AttemptReviewData | null;
}) {
  const [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [data]);
  const pageSize = 20;
  const questions = data?.questions ?? [];
  const pageCount = Math.max(1, Math.ceil(questions.length / pageSize));
  const pageQuestions = questions.slice(page * pageSize, (page + 1) * pageSize);
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col overflow-hidden">
      <DialogHeader><DialogTitle>{data?.title ?? 'Practice result'}</DialogTitle>{data && <DialogDescription>{new Date(data.completedAt).toLocaleString('en-NG')} · {data.score}/{data.total} ({data.percentage}%)</DialogDescription>}</DialogHeader>
      <div className="min-h-0 space-y-4 overflow-y-auto pr-1">
        {loading && <p className="py-8 text-center text-sm text-muted-foreground">Loading your saved result…</p>}
        {!loading && pageQuestions.map((q, index) => <article key={q.id} className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-primary">{q.subject ?? q.category?.replace(/_/g, ' ') ?? 'Question'} · {page * pageSize + index + 1}</p><Badge variant={q.is_correct ? 'secondary' : 'outline'}>{q.is_correct ? 'Correct' : q.selected_option ? 'Incorrect' : 'Not answered'}</Badge></div>
          {q.reference && <div className="mb-4 border-l-2 border-primary pl-3"><h3 className="mb-2 font-semibold">{q.reference.title}</h3><PreviewRich value={q.reference.content} images={data.images} />{q.reference.image_path && data.images[q.reference.image_path] && <img src={data.images[q.reference.image_path]} alt={q.reference.title} className="mt-2 max-h-80 max-w-full object-contain" />}</div>}
          <PreviewRich value={q.body} images={data.images} />
          <div className="mt-4 space-y-2">{(['A', 'B', 'C', 'D', 'E'] as const).map(key => {
            const value = q[`option_${key.toLowerCase()}` as 'option_a'];
            if (!value) return null;
            const chosen = q.selected_option === key;
            const correct = q.correct_option === key;
            return <div key={key} className={`flex items-start gap-3 rounded-lg border p-3 ${correct ? 'border-success bg-success/5' : chosen ? 'border-destructive bg-destructive/5' : 'border-border'}`}><span className="font-semibold">{key}.</span><div className="min-w-0 flex-1"><PreviewRich value={value} images={data.images} /></div>{chosen && <span className="text-xs text-muted-foreground">Your answer</span>}</div>;
          })}</div>
          <div className="mt-4 border-t border-border pt-3 text-sm"><div><p className="font-semibold">Correct answer: {q.correct_option ?? 'Not supplied'}</p>{q.correct_option && q[`option_${q.correct_option.toLowerCase()}` as 'option_a'] && <div className="mt-1"><PreviewRich value={q[`option_${q.correct_option.toLowerCase()}` as 'option_a']} images={data.images} /></div>}</div><p className="mt-1 text-muted-foreground">Your answer: {q.selected_option ?? 'Not answered'}</p>{q.explanation && <div className="mt-3"><p className="mb-1 font-semibold">Explanation</p><PreviewRich value={q.explanation} images={data.images} /></div>}</div>
        </article>)}
        {!loading && data && !data.questions.length && <p className="text-sm text-muted-foreground">No question details were saved for this result.</p>}
        {!loading && questions.length > pageSize && <nav aria-label="Result pages" className="flex items-center justify-between gap-3 border-t border-border pt-3"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous 20</Button><span className="text-xs text-muted-foreground">{page * pageSize + 1}–{Math.min((page + 1) * pageSize, questions.length)} of {questions.length}</span><Button size="sm" variant="outline" disabled={page >= pageCount - 1} onClick={() => setPage(p => p + 1)}>Next 20</Button></nav>}
      </div>
    </DialogContent>
  </Dialog>;
}
