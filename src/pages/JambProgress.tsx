import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Award, CalendarClock, ChartNoAxesColumnIncreasing, Play, Target, TrendingUp } from 'lucide-react';
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { previewRequest } from '@/lib/jambPreview';
import { aggregateSubjectResults, formatLocalDate, formatLocalTime, loadOwnCbtAttempts, progressStats, type CbtAttemptSummary, type LearningQuestionResult } from '@/lib/learningProgress';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import AttemptReviewDialog, { type AttemptReviewData } from '@/components/AttemptReviewDialog';

export default function JambProgress({ exam = 'JAMB' }: { exam?: 'JAMB' | 'WAEC' }) {
  const base = exam.toLowerCase();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<CbtAttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [review, setReview] = useState<AttemptReviewData | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError('');
    try { setRows(await loadOwnCbtAttempts(user.id, exam)); }
    catch (e) { setError(toUserMessage(e)); }
    finally { setLoading(false); }
  }, [user?.id, exam]);
  useEffect(() => { void load(); }, [load]);

  const openReview = async (id: string) => {
    setReviewOpen(true); setReviewLoading(true); setReview(null);
    try {
      const data = await previewRequest({ action: 'result', exam, attemptId: id });
      const attempt = data.attempt;
      if (!attempt) throw new Error('Saved result is unavailable.');
      setReview({
        title: `${exam} CBT Practice`, completedAt: attempt.completed_at, score: attempt.score,
        total: attempt.total_questions, percentage: Number(attempt.percentage),
        questions: Array.isArray(attempt.question_results) ? attempt.question_results as unknown as LearningQuestionResult[] : [], images: data.images,
      });
    } catch (e) { setError(toUserMessage(e)); setReviewOpen(false); }
    finally { setReviewLoading(false); }
  };

  const stats = progressStats(rows);
  const subjects = aggregateSubjectResults(rows);
  const trend = [...rows].sort((a, b) => Date.parse(a.completed_at) - Date.parse(b.completed_at)).map((r, i) => ({ name: `${i + 1}`, date: formatLocalDate(r.completed_at), percentage: Number(r.percentage) }));

  return <main className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate(`/exam-prep/${base}`)}><ArrowLeft className="mr-1 h-4 w-4" />{exam} Preparation</Button>
      {exam === 'JAMB' && <Button size="sm" onClick={() => navigate('/jamb-practice?exam=JAMB')}><Play className="mr-1 h-4 w-4" />Start practice</Button>}
    </div>
    <div><h1 className="text-2xl font-bold text-foreground">My Progress</h1><p className="mt-1 text-sm text-muted-foreground">Your completed {exam} practice sessions, saved privately to your account.</p></div>
    {error && <div role="alert" className="rounded-lg border border-destructive bg-destructive/5 p-3 text-sm text-destructive"><p>{error}</p><Button variant="outline" size="sm" className="mt-2" onClick={() => void load()}>Try again</Button></div>}
    {loading ? <p className="py-12 text-center text-sm text-muted-foreground">Loading your progress…</p> : rows.length === 0 ? <Card><CardContent className="flex flex-col items-center p-8 text-center"><ChartNoAxesColumnIncreasing className="h-12 w-12 text-primary" /><h2 className="mt-4 text-lg font-semibold">No completed practice yet</h2><p className="mt-2 max-w-md text-sm text-muted-foreground">{exam === 'JAMB' ? 'Complete and submit a JAMB CBT practice session to start your progress history. Abandoned sessions are not recorded.' : 'WAEC scored practice is coming soon. Your completed WAEC sessions will appear here once it is available.'}</p>{exam === 'JAMB' && <Button className="mt-5" onClick={() => navigate('/jamb-practice?exam=JAMB')}>Start your first practice</Button>}</CardContent></Card> : <>
      <section aria-label="Progress summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Completed sessions', value: stats.sessions, icon: Target },
          { label: 'Average score', value: `${stats.average}%`, icon: TrendingUp },
          { label: 'Highest score', value: `${stats.highest}%`, icon: Award },
          { label: 'Most recent', value: stats.latest ? formatLocalDate(stats.latest) : '—', icon: CalendarClock },
        ].map(item => <Card key={item.label}><CardContent className="p-4"><item.icon className="h-5 w-5 text-primary" /><p className="mt-3 text-xs text-muted-foreground">{item.label}</p><p className="mt-1 text-xl font-bold text-card-foreground">{item.value}</p></CardContent></Card>)}
      </section>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="min-w-0"><CardHeader><CardTitle className="text-base">Performance trend</CardTitle></CardHeader><CardContent><div className="h-64 w-full" aria-label="Practice percentage trend chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} /><YAxis domain={[0, 100]} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} /><Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--card-foreground))' }} formatter={(value) => [`${value}%`, 'Score']} labelFormatter={(label, payload) => payload[0]?.payload?.date ?? `Practice ${label}`} /><Line type="monotone" dataKey="percentage" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ fill: 'hsl(var(--secondary))', stroke: 'hsl(var(--primary))' }} /></LineChart></ResponsiveContainer></div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Subject performance</CardTitle></CardHeader><CardContent className="space-y-4">{subjects.map(subject => <div key={subject.subject}><div className="mb-1 flex items-center justify-between gap-2 text-sm"><span className="font-medium">{subject.subject}</span><span className="text-muted-foreground">{subject.percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${subject.percentage}%` }} /></div><p className="mt-1 text-xs text-muted-foreground">{subject.score}/{subject.total} correct · {subject.attempted} attempted</p></div>)}</CardContent></Card>
      </div>
      <Card className="overflow-hidden"><CardHeader><CardTitle className="text-base">Practice history</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0 sm:p-6"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="p-3">Date</th><th className="p-3">Time</th><th className="p-3">Subjects</th><th className="p-3">Attempted</th><th className="p-3">Correct</th><th className="p-3">Incorrect</th><th className="p-3">Score</th><th className="p-3">Percentage</th><th className="p-3" aria-label="Review action" /></tr></thead><tbody>{rows.map(row => <tr key={row.id} className="border-b border-border last:border-0"><td className="whitespace-nowrap p-3">{formatLocalDate(row.completed_at)}</td><td className="whitespace-nowrap p-3">{formatLocalTime(row.completed_at)}</td><td className="min-w-64 p-3"><div className="flex flex-wrap gap-1">{row.subjects.map(subject => <Badge key={subject} variant="outline">{subject}</Badge>)}</div></td><td className="p-3">{row.attempted_questions}/{row.total_questions}</td><td className="p-3 text-success">{row.correct_answers}</td><td className="p-3 text-destructive">{row.incorrect_answers}</td><td className="p-3">{row.score}/{row.total_questions}</td><td className="p-3 font-semibold">{Number(row.percentage)}%</td><td className="p-3"><Button size="sm" variant="outline" onClick={() => void openReview(row.id)}>Review</Button></td></tr>)}</tbody></table></CardContent></Card>
    </>}
    <AttemptReviewDialog open={reviewOpen} onOpenChange={setReviewOpen} loading={reviewLoading} data={review} />
  </main>;
}
