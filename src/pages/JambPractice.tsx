import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clock, PenLine, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { clearRevealState, JAMB_SUBJECT_LIMIT, jambSelectionError, EMPTY_REVEAL, loadPracticeSession, loadRevealState, previewRequest, savePracticeSession, saveRevealState, secondsRemaining, setPracticeAnswer, type PreviewCollection, type PreviewData, type PreviewQuestion, type RevealState } from '@/lib/jambPreview';
import { OPTION_KEYS, QUESTION_TYPE_LABELS, type QuestionType } from '@/lib/questionCollections';
import { PreviewReference, PreviewRich } from '@/components/PreviewQuestionContent';

type Section = 'objective' | 'theory' | 'practical';
const SELF_MARKS = [['got', 'I got it'], ['partly', 'Partly'], ['missed', 'Missed']] as const;

export default function JambPractice() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const exam = params.get('exam') === 'WAEC' ? 'WAEC' : 'JAMB';
  const title = `${exam} CBT Simulator`;
  const [year, setYear] = useState<number | null>(null);
  // Theory/Practical are pen-and-paper self-assessment: no online answer entry, no auto-marking.
  // Reveal + self-mark state lives in this browser session only (no attempt history tables).
  const [revealed, setRevealed] = useState<RevealState>(() => loadRevealState(window.sessionStorage, exam));
  const [collections, setCollections] = useState<PreviewCollection[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [minutes, setMinutes] = useState(60);
  const [data, setData] = useState<PreviewData | null>(null);
  const [result, setResult] = useState<PreviewData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const answersRef = useRef(answers);
  const [index, setIndex] = useState(0);
  const [section, setSection] = useState<Section>('objective');
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const years = [...new Set(collections.map(c => c.year).filter((v): v is number => typeof v === 'number'))].sort((a,b) => b-a);
  const shownCollections = collections.filter(c => year === null || c.year === year);
  const submitting = useRef(false);
  const [restored, setRestored] = useState(false);
  useEffect(() => { setRevealed(loadRevealState(window.sessionStorage, exam)); }, [exam]);
  useEffect(() => {
    let cancelled = false;
    setRestored(false); setCollections([]); setSelected([]); setYear(null); setData(null); setResult(null); setAnswers({}); answersRef.current = {}; setError('');
    previewRequest({ action: 'list', exam }).then(d => {
      if (cancelled) return;
      setCollections(d.collections);
      setYear(d.collections[0]?.year ?? null);
      const saved = user ? loadPracticeSession(window.sessionStorage, user.id, exam) : null;
      if (saved && saved.selected.every(id => d.collections.some(c => c.id === id))) {
        setData(saved.data); setResult(saved.result); setAnswers(saved.answers); answersRef.current = saved.answers;
        setIndex(saved.index); setYear(saved.year); setSelected(saved.selected); setMinutes(saved.minutes);
      }
      setRestored(true);
      if (!d.collections.length) setError(`${exam} questions are still being uploaded.`);
    }).catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [exam, user?.id]);
  useEffect(() => {
    if (!restored || !user) return;
    savePracticeSession(window.sessionStorage, user.id, exam, data ? { data, result, answers, index, year, selected, minutes } : null);
  }, [restored, user?.id, exam, data, result, answers, index, year, selected, minutes]);
  const submit = useCallback(async () => {
    if (!data?.token || submitting.current || result) return;
    submitting.current = true; setBusy(true); setError('');
    try { const r = await previewRequest({ action: 'submit', exam, token: data.token, answers: answersRef.current }); setResult(r); setIndex(0); setSection('objective'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Submission failed. Please retry.'); }
    finally { setBusy(false); submitting.current = false; }
  }, [data, result, exam]);
  useEffect(() => {
    if (!data?.deadline || result) return;
    const tick = () => { const s = secondsRemaining(data.deadline ?? 0, Date.now()); setRemaining(s); if (!s) void submit(); };
    tick(); const timer = window.setInterval(tick, 1000); return () => window.clearInterval(timer);
  }, [data, result, submit]);
  const updateRevealed = (next: RevealState) => { setRevealed(next); saveRevealState(window.sessionStorage, exam, next); };
  const resetAttempt = () => {
    setData(null); setResult(null); setAnswers({}); answersRef.current = {};
    setRevealed({ ...EMPTY_REVEAL }); clearRevealState(window.sessionStorage, exam); setIndex(0); setSection('objective');
  };
  const start = async () => {
    setBusy(true); setError('');
    try {
      const d = await previewRequest({ action: 'start', exam, collectionIds: selected, minutes });
      setData(d); setResult(null); setAnswers({}); answersRef.current = {};
      setRevealed({ ...EMPTY_REVEAL }); clearRevealState(window.sessionStorage, exam); setIndex(0); setSection('objective');
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not start practice'); }
    finally { setBusy(false); }
  };
  const jambError = exam === 'JAMB' ? jambSelectionError(selected.map(id => collections.find(c => c.id === id)?.subject ?? '')) : null;
  const displayed = result ?? data;
  const question = displayed?.questions[index];
  const isObjective = (question?.question_type ?? 'objective') === 'objective';
  const theoryQs = (result?.questions ?? []).filter(q => q.question_type === 'theory');
  const practicalQs = (result?.questions ?? []).filter(q => q.question_type === 'practical');
  const objectiveQs = (result?.questions ?? []).filter(q => q.question_type === 'objective');
  const writtenQs = [...theoryQs, ...practicalQs];
  const answeredCount = Object.keys(answers).length;
  const optionsDisabled = !!result || busy || remaining === 0;
  const mark = (id: string, value: string) => updateRevealed({ ...revealed, marks: { ...revealed.marks, [id]: value } });

  const selfMarkButtons = (q: PreviewQuestion) => <div><p className="mb-2 text-sm text-muted-foreground">Compare with your written answer and mark yourself:</p><div className="flex flex-wrap gap-2">{SELF_MARKS.map(([k, l]) => <Button key={k} size="sm" variant={revealed.marks[q.id] === k ? 'default' : 'outline'} aria-pressed={revealed.marks[q.id] === k} onClick={() => mark(q.id, k)}>{l}</Button>)}</div></div>;

  const objectiveReviewCard = (q: PreviewQuestion, n: number) => <article key={q.id} className="rounded-lg border border-border bg-card p-4">
    <p className="mb-3 text-sm font-semibold text-primary">{result?.collections.find(c => c.id === q.collection_id)?.subject} · Question {n}</p>
    <PreviewReference question={q} data={result!} />
    <PreviewRich value={q.body} images={result!.images} />
    <div role="radiogroup" aria-label="Answer options" className="mt-5 space-y-2">{OPTION_KEYS.map(key => {
      const value = q[`option_${key.toLowerCase()}` as 'option_a']; if (!value) return null;
      const chosen = result?.answers?.[q.id] === key;
      return <div key={key} className={`flex items-start gap-3 rounded-lg border p-3 ${chosen ? 'border-primary bg-muted' : 'border-border'}`}>
        <span className="font-semibold">{key}.</span><div className="min-w-0 flex-1"><PreviewRich value={value} images={result!.images} /></div>
      </div>;
    })}</div>
    <section className="mt-5 border-t border-border pt-4"><h3 className="font-semibold">Correct answer: {q.correct_option}</h3><p className="mb-2 text-sm text-muted-foreground">Your answer: {result?.answers?.[q.id] ?? 'Not answered'}</p><PreviewRich value={q.explanation} images={result!.images} /></section>
  </article>;

  const writtenSection = (kind: 'theory' | 'practical', qs: PreviewQuestion[]) => {
    const isRevealed = revealed[kind];
    const label = QUESTION_TYPE_LABELS[kind];
    return <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
        <div><h3 className="font-semibold">{label} questions — pen-and-paper self-assessment</h3>
          <p className="mt-1 text-sm text-muted-foreground">Read each question here and write your answer on paper. When you have finished, click “Submit {label}” to reveal the suggested answers and marking guidance. Nothing is uploaded or automatically marked.</p></div>
        {isRevealed ? <Badge variant="secondary">Suggested answers revealed</Badge> : <Button onClick={() => updateRevealed({ ...revealed, [kind]: true })}><Send className="mr-2 h-4 w-4" />Submit {label}</Button>}
      </div>
      {qs.map((q, i) => <article key={q.id} className="rounded-lg border border-border bg-card p-4">
        <p className="mb-3 text-sm font-semibold text-primary">{result?.collections.find(c => c.id === q.collection_id)?.subject} · {label} question {i + 1}</p>
        <PreviewReference question={q} data={result!} />
        <PreviewRich value={q.body} images={result!.images} />
        {isRevealed
          ? <section className="mt-5 space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Suggested answer / marking guide</h3><PreviewRich value={q.explanation} images={result!.images} />{selfMarkButtons(q)}</section>
          : <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><PenLine className="h-4 w-4" />Suggested answer hidden until you click “Submit {label}”.</p>}
      </article>)}
    </section>;
  };

  return <main className="mx-auto max-w-5xl px-4 py-6 pb-24">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate(`/exam-prep/${exam.toLowerCase()}`)}><ChevronLeft className="mr-1 h-4 w-4" />{exam} Preparation</Button>
      <div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{exam === 'JAMB' ? 'Practice only · Not an official examination' : 'Incomplete question bank · Practice only · Not an official examination product'}</p></div>
    </div>
    {error && <p role="alert" className="mb-4 text-destructive">{error}</p>}
    {!data ? <section className="space-y-5">
      <h2 className="text-lg font-semibold">Available subjects</h2>
      <div className="flex flex-wrap gap-2" aria-label="Exam year">{years.map(y => <Button key={y} variant={year === y ? 'default' : 'outline'} onClick={() => { setYear(y); setSelected([]); }}>{y}</Button>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">{shownCollections.map(c => <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-4">
        <Checkbox checked={selected.includes(c.id)} disabled={exam === 'JAMB' && !selected.includes(c.id) && selected.length >= JAMB_SUBJECT_LIMIT} onCheckedChange={checked => setSelected(s => checked ? (exam === 'JAMB' && s.length >= JAMB_SUBJECT_LIMIT ? s : [...s, c.id]) : s.filter(id => id !== c.id))} aria-label={c.subject} />
        <span className="min-w-0 flex-1 font-medium">{c.subject}</span><Badge variant="secondary">{c.count}</Badge>
      </label>)}</div>
      {exam === 'JAMB' && <p role="status" className="text-sm text-muted-foreground">{selected.length} / {JAMB_SUBJECT_LIMIT} subjects selected · English is compulsory, then choose three more. {jambError ?? 'Ready to start.'}</p>}
      {!collections.length && !error && <p className="text-muted-foreground">Loading published subjects…</p>}
      <label className="flex items-center gap-3">Practice duration (minutes)<Input aria-label="Practice duration (minutes)" className="w-24" type="number" min={1} max={180} value={minutes} onChange={e => setMinutes(Number(e.target.value))} /></label>
      <Button disabled={busy || !selected.length || (exam === 'JAMB' && !!jambError) || !Number.isInteger(minutes) || minutes < 1 || minutes > 180} onClick={start}>{busy ? 'Starting…' : 'Start practice'}</Button>
    </section> : displayed && question ? <>
      {exam === 'JAMB' && <div aria-label="Selected subjects" className="mb-3 flex flex-wrap gap-2">{displayed.collections.map(c => <Badge key={c.id} variant="outline">{c.subject}</Badge>)}</div>}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
        {result ? <div role="status" className="text-lg font-semibold">{exam === 'WAEC' ? 'Objective score' : 'Score'}: {result.score} / {result.total}{writtenQs.length > 0 && <p className="text-sm font-normal text-muted-foreground">Theory/Practical self-assessed: {writtenQs.filter(q => revealed.marks[q.id] === 'got').length} got it · {writtenQs.filter(q => revealed.marks[q.id] === 'partly').length} partly · {writtenQs.filter(q => revealed.marks[q.id] === 'missed').length} missed (not part of the score)</p>}{result.timedOut && <p className="text-sm text-muted-foreground">Late submission: answers were not scored.</p>}</div> : <><span>{answeredCount} / {data.questions.filter(q => q.question_type === 'objective').length} objective answered</span><span role="timer" className="flex items-center gap-2 font-mono"><Clock className="h-4 w-4" />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span><Button disabled={busy} onClick={() => void submit()}><Send className="mr-2 h-4 w-4" />{busy ? 'Submitting…' : 'Submit practice'}</Button></>}
      </div>
      {result && exam === 'WAEC' ? <div className="space-y-6">
        <nav aria-label="Result sections" className="flex flex-wrap gap-2">
          <Button variant={section === 'objective' ? 'default' : 'outline'} aria-pressed={section === 'objective'} onClick={() => setSection('objective')}>Objective Results</Button>
          {theoryQs.length > 0 && <Button variant={section === 'theory' ? 'default' : 'outline'} aria-pressed={section === 'theory'} onClick={() => setSection('theory')}>Theory Questions</Button>}
          {practicalQs.length > 0 && <Button variant={section === 'practical' ? 'default' : 'outline'} aria-pressed={section === 'practical'} onClick={() => setSection('practical')}>Practical Questions</Button>}
        </nav>
        {section === 'objective' && <div className="space-y-4">{objectiveQs.map((q, i) => objectiveReviewCard(q, i + 1))}</div>}
        {section === 'theory' && theoryQs.length > 0 && writtenSection('theory', theoryQs)}
        {section === 'practical' && practicalQs.length > 0 && writtenSection('practical', practicalQs)}
      </div> : <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
        <section className="min-w-0">
          <p className="mb-3 text-sm font-semibold text-primary">{displayed.collections.find(c => c.id === question.collection_id)?.subject} · Question {index + 1} of {displayed.questions.length}</p>
          <PreviewReference question={question} data={displayed} />
          <PreviewRich value={question.body} images={displayed.images} />
          {!isObjective && <div className="mt-5 space-y-2"><Badge variant="outline">{QUESTION_TYPE_LABELS[question.question_type as QuestionType]}</Badge>
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><PenLine className="h-4 w-4" />Answer this {QUESTION_TYPE_LABELS[question.question_type as QuestionType]} question on paper. After submitting, open its section on the results page and click “Submit {QUESTION_TYPE_LABELS[question.question_type as QuestionType]}” to reveal the suggested answer.</p></div>}
          {isObjective && <div role="radiogroup" aria-label="Answer options" className="mt-5 space-y-2">{OPTION_KEYS.map(key => {
            const value = question[`option_${key.toLowerCase()}` as 'option_a']; if (!value) return null;
            const chosen = (result?.answers ?? answers)[question.id] === key;
            return <label key={key} className={`flex items-start gap-3 rounded-lg border p-3 ${chosen ? 'border-primary bg-muted' : 'border-border'}`}>
              <input className="mt-1 shrink-0" type="radio" name={question.id} aria-label={`Option ${key}`} checked={chosen} disabled={optionsDisabled} onChange={() => { const next = setPracticeAnswer(answersRef.current, question.id, key); answersRef.current = next; setAnswers(next); }} />
              <span className="font-semibold">{key}.</span><div className="min-w-0 flex-1"><PreviewRich value={value} images={displayed.images} /></div>
            </label>;
          })}</div>}
          {result && isObjective && <section className="mt-5 border-t border-border pt-4"><h3 className="font-semibold">Correct answer: {question.correct_option}</h3><p className="mb-2 text-sm text-muted-foreground">Your answer: {result.answers?.[question.id] ?? 'Not answered'}</p><PreviewRich value={question.explanation} images={displayed.images} /></section>}
          <div className="mt-5 flex justify-between"><Button variant="outline" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft className="h-4 w-4" />Previous</Button><Button variant="outline" disabled={index === displayed.questions.length - 1} onClick={() => setIndex(i => i + 1)}>Next<ChevronRight className="h-4 w-4" /></Button></div>
        </section>
        <nav aria-label="Question navigation" className="min-w-0"><div className="grid max-h-96 grid-cols-5 gap-2 overflow-y-auto pr-1">{displayed.questions.map((q, i) => <Button key={q.id} size="sm" className="h-9 px-0" variant={i === index ? 'default' : (result?.answers ?? answers)[q.id] ? 'secondary' : 'outline'} aria-label={`Question ${i + 1}`} aria-current={i === index ? 'step' : undefined} onClick={() => setIndex(i)}>{i + 1}</Button>)}</div></nav>
      </div>}
      {result && <div className="mt-6 flex flex-wrap gap-2"><Button variant="outline" onClick={resetAttempt}>New practice</Button>{exam === 'JAMB' && <Button onClick={() => navigate('/jamb/progress')}>View My Progress</Button>}</div>}
    </> : null}
  </main>;
}
