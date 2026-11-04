import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Textarea } from '@/components/ui/textarea';
import { ChevronLeft, ChevronRight, Clock, FileText, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAdmin } from '@/contexts/AdminContext';
import { previewRequest, secondsRemaining, setPracticeAnswer, type PreviewCollection, type PreviewData } from '@/lib/jambPreview';
import { OPTION_KEYS, QUESTION_TYPE_LABELS, type QuestionType } from '@/lib/questionCollections';
import { PreviewReference, PreviewRich } from '@/components/PreviewQuestionContent';

export default function JambPractice() {
  const { isAdminAuthenticated } = useAdmin();
  const [params] = useSearchParams();
  const exam = params.get('exam') === 'WAEC' ? 'WAEC' : 'JAMB';
  const title = exam === 'WAEC' ? 'WAEC Practice Preview' : 'JAMB 2025 Practice Preview';
  // Written Theory/Practical answers and self-assessment stay in this browser session only.
  const [written, setWritten] = useState<Record<string, string>>({});
  const [selfMark, setSelfMark] = useState<Record<string, string>>({});
  const [collections, setCollections] = useState<PreviewCollection[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [minutes, setMinutes] = useState(60);
  const [data, setData] = useState<PreviewData | null>(null);
  const [result, setResult] = useState<PreviewData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const answersRef = useRef(answers);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  useEffect(() => { previewRequest({ action: 'list', exam }).then(d => setCollections(d.collections)).catch(e => setError(e.message)); }, [exam]);
  const submit = useCallback(async () => {
    if (!data?.token || submitting.current || result) return;
    submitting.current = true; setBusy(true); setError('');
    try { const r = await previewRequest({ action: 'submit', exam, token: data.token, answers: answersRef.current }); setResult(r); setIndex(0); }
    catch (e) { setError(e instanceof Error ? e.message : 'Submission failed. Please retry.'); }
    finally { setBusy(false); submitting.current = false; }
  }, [data, result]);
  useEffect(() => {
    if (!data?.deadline || result) return;
    const tick = () => { const s = secondsRemaining(data.deadline ?? 0, Date.now()); setRemaining(s); if (!s) void submit(); };
    tick(); const timer = window.setInterval(tick, 1000); return () => window.clearInterval(timer);
  }, [data, result, submit]);
  const start = async () => {
    setBusy(true); setError('');
    try { const d = await previewRequest({ action: 'start', exam, collectionIds: selected, minutes }); setData(d); setResult(null); setAnswers({}); setWritten({}); setSelfMark({}); answersRef.current = {}; setIndex(0); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not start practice'); }
    finally { setBusy(false); }
  };
  const displayed = result ?? data;
  const question = displayed?.questions[index];
  const isObjective = (question?.question_type ?? 'objective') === 'objective';
  const writtenQs = (displayed?.questions ?? []).filter(q => q.question_type !== 'objective');
  const answeredCount = Object.keys(answers).length + Object.values(written).filter(v => v.trim()).length;
  const optionsDisabled = !!result || busy || remaining === 0;
  return <main className="mx-auto max-w-5xl px-4 py-6 pb-24">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">Incomplete question bank · Practice only · Not an official examination product</p></div>
      {isAdminAuthenticated && <Button asChild variant="outline"><Link to={exam === 'WAEC' ? '/jamb-preview/pdf?exam=WAEC' : '/jamb-preview/pdf'}><FileText className="mr-2 h-4 w-4" />PDF review</Link></Button>}
    </div>
    {error && <p role="alert" className="mb-4 text-destructive">{error}</p>}
    {!data ? <section className="space-y-5">
      <h2 className="text-lg font-semibold">Available subjects</h2>
      <div className="grid gap-3 sm:grid-cols-2">{collections.map(c => <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-4">
        <Checkbox checked={selected.includes(c.id)} onCheckedChange={checked => setSelected(s => checked ? [...s, c.id] : s.filter(id => id !== c.id))} aria-label={c.subject} />
        <span className="min-w-0 flex-1 font-medium">{c.subject}</span><Badge variant="secondary">{c.count}</Badge>
      </label>)}</div>
      {!collections.length && !error && <p className="text-muted-foreground">Loading published subjects…</p>}
      <label className="flex items-center gap-3">Practice duration (minutes)<Input aria-label="Practice duration (minutes)" className="w-24" type="number" min={1} max={180} value={minutes} onChange={e => setMinutes(Number(e.target.value))} /></label>
      <Button disabled={busy || !selected.length || !Number.isInteger(minutes) || minutes < 1 || minutes > 180} onClick={start}>{busy ? 'Starting…' : 'Start practice'}</Button>
    </section> : displayed && question ? <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
        {result ? <div role="status" className="text-lg font-semibold">{exam === 'WAEC' ? 'Objective score' : 'Score'}: {result.score} / {result.total}{writtenQs.length > 0 && <p className="text-sm font-normal text-muted-foreground">Theory/Practical self-assessed: {writtenQs.filter(q => selfMark[q.id] === 'got').length} got it · {writtenQs.filter(q => selfMark[q.id] === 'partly').length} partly · {writtenQs.filter(q => selfMark[q.id] === 'missed').length} missed (not part of the score)</p>}{result.timedOut && <p className="text-sm text-muted-foreground">Late submission: answers were not scored.</p>}</div> : <><span>{answeredCount} / {data.questions.length} answered</span><span role="timer" className="flex items-center gap-2 font-mono"><Clock className="h-4 w-4" />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span><Button disabled={busy} onClick={() => void submit()}><Send className="mr-2 h-4 w-4" />{busy ? 'Submitting…' : 'Submit practice'}</Button></>}
      </div>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
        <section className="min-w-0">
          <p className="mb-3 text-sm font-semibold text-primary">{displayed.collections.find(c => c.id === question.collection_id)?.subject} · Question {index + 1} of {displayed.questions.length}</p>
          <PreviewReference question={question} data={displayed} />
          <PreviewRich value={question.body} images={displayed.images} />
          {!isObjective && <div className="mt-5 space-y-2"><Badge variant="outline">{QUESTION_TYPE_LABELS[question.question_type as QuestionType]}</Badge>
            <Textarea aria-label="Your written answer" rows={8} placeholder="Write your answer here…" value={written[question.id] ?? ''} disabled={optionsDisabled} onChange={e => setWritten(w => ({ ...w, [question.id]: e.target.value }))} /></div>}
          {isObjective && <div role="radiogroup" aria-label="Answer options" className="mt-5 space-y-2">{OPTION_KEYS.map(key => {
            const value = question[`option_${key.toLowerCase()}` as 'option_a']; if (!value) return null;
            const chosen = (result?.answers ?? answers)[question.id] === key;
            return <label key={key} className={`flex items-start gap-3 rounded-lg border p-3 ${chosen ? 'border-primary bg-muted' : 'border-border'}`}>
              <input className="mt-1 shrink-0" type="radio" name={question.id} aria-label={`Option ${key}`} checked={chosen} disabled={optionsDisabled} onChange={() => { const next = setPracticeAnswer(answersRef.current, question.id, key); answersRef.current = next; setAnswers(next); }} />
              <span className="font-semibold">{key}.</span><div className="min-w-0 flex-1"><PreviewRich value={value} images={displayed.images} /></div>
            </label>;
          })}</div>}
          {result && !isObjective && <section className="mt-5 space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Model answer / marking guide</h3><PreviewRich value={question.explanation} images={displayed.images} />
            <div><p className="mb-2 text-sm text-muted-foreground">Compare with your answer and mark yourself:</p><div className="flex flex-wrap gap-2">{([['got', 'I got it'], ['partly', 'Partly'], ['missed', 'Missed']] as const).map(([k, l]) => <Button key={k} size="sm" variant={selfMark[question.id] === k ? 'default' : 'outline'} aria-pressed={selfMark[question.id] === k} onClick={() => setSelfMark(m => ({ ...m, [question.id]: k }))}>{l}</Button>)}</div></div></section>}
          {result && isObjective && <section className="mt-5 border-t border-border pt-4"><h3 className="font-semibold">Correct answer: {question.correct_option}</h3><p className="mb-2 text-sm text-muted-foreground">Your answer: {result.answers?.[question.id] ?? 'Not answered'}</p><PreviewRich value={question.explanation} images={displayed.images} /></section>}
          <div className="mt-5 flex justify-between"><Button variant="outline" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft className="h-4 w-4" />Previous</Button><Button variant="outline" disabled={index === displayed.questions.length - 1} onClick={() => setIndex(i => i + 1)}>Next<ChevronRight className="h-4 w-4" /></Button></div>
        </section>
        <nav aria-label="Question navigation" className="min-w-0"><div className="grid max-h-96 grid-cols-5 gap-2 overflow-y-auto pr-1">{displayed.questions.map((q, i) => <Button key={q.id} size="sm" className="h-9 px-0" variant={i === index ? 'default' : ((result?.answers ?? answers)[q.id] || written[q.id]?.trim()) ? 'secondary' : 'outline'} aria-label={`Question ${i + 1}`} aria-current={i === index ? 'step' : undefined} onClick={() => setIndex(i)}>{i + 1}</Button>)}</div></nav>
      </div>
      {result && <Button className="mt-6" variant="outline" onClick={() => { setData(null); setResult(null); setAnswers({}); setWritten({}); setSelfMark({}); answersRef.current = {}; }}>New practice</Button>}
    </> : null}
  </main>;
}