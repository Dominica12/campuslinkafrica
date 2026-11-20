import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QUESTION_TYPES, QUESTION_TYPE_LABELS } from '@/lib/questionCollections';
import { Printer, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAdmin } from '@/contexts/AdminContext';
import { previewRequest, type PreviewData } from '@/lib/jambPreview';
import { PreviewOptions, PreviewReference, PreviewRich } from '@/components/PreviewQuestionContent';
import { pdfYears } from '@/lib/storeAccess';
import { pdfAnswer } from '@/lib/jambPdfAnswers';
import './jamb-preview.css';

type Part = 'questions' | 'answers' | 'all';
const PART_LABELS: Record<Part, string> = {
  questions: 'Question paper (no answers)',
  answers: 'Suggested answers & marking guide',
  all: 'Combined review (questions + answers)',
};

export default function JambPdfPreview() {
  const [params, setParams] = useSearchParams();
  const { isAdminAuthenticated } = useAdmin();
  const exam = params.get('exam') === 'WAEC' ? 'WAEC' : 'JAMB';
  const jambPackage = params.get('package') === 'jamb-pdf' && exam === 'JAMB';
  const name = jambPackage ? 'JAMB Past Questions PDF' : exam === 'WAEC' ? 'WAEC' : 'JAMB 2025';
  const [year, setYear] = useState<number | null>(null);
  const requested = params.get('part');
  // The paid JAMB booklet includes answers; other preview access remains unchanged.
  const part: Part = jambPackage ? 'all' : !isAdminAuthenticated ? 'questions' : requested === 'questions' || requested === 'answers' ? requested : 'all';
  const [data, setData] = useState<PreviewData | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const printedEntry = useRef<string | null>(null);
  const mode = params.get('mode');
  useEffect(() => { const title = document.title; document.title = jambPackage ? `CampusLink ${name}` : `CampusLink ${name} — Incomplete Practice Preview`; return () => { document.title = title; }; }, [name, jambPackage]);
  useEffect(() => {
    setData(null); setReady(false); setError('');
    if (!jambPackage && !isAdminAuthenticated) { setError('Admin access required'); return; }
    previewRequest({ action: 'pdf', exam, part, ...(jambPackage ? { package: 'jamb-pdf' } : {}) }).then(setData).catch(e => setError(e.message));
  }, [exam, part, jambPackage, isAdminAuthenticated]);
  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      await document.fonts.ready;
      const imgs = Array.from(root.current?.querySelectorAll('img') ?? []);
      await Promise.all(imgs.map(img => img.decode().catch(() => undefined)));
      const failed = imgs.filter(img => !img.complete || !img.naturalWidth);
      const unresolved = root.current?.querySelectorAll('img[data-path]:not([src])').length ?? 0;
      if (!cancelled) { if (failed.length || unresolved) setError(`${failed.length + unresolved} image(s) could not load. PDF printing is blocked until images are available.`); else setReady(true); }
    }, 500);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [data, year]);
  useEffect(() => {
    if (!jambPackage || !ready || error || !['download', 'print'].includes(mode ?? '') || printedEntry.current === mode) return;
    const timer = window.setTimeout(() => { printedEntry.current = mode; window.print(); }, 100);
    return () => window.clearTimeout(timer);
  }, [jambPackage, ready, error, mode]);
  const collections = jambPackage ? [...(data?.collections ?? [])].filter(c => year === null || c.year === year).sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || a.subject.localeCompare(b.subject)) : data?.collections ?? [];
  const setPart = (p: Part) => setParams(prev => { const next = new URLSearchParams(prev); next.set('part', p); return next; });
  return <main className="preview-pdf mx-auto max-w-4xl px-4 py-6 pb-24">
    <div className="preview-controls mb-5 flex flex-wrap items-center justify-between gap-3"><Button asChild variant="outline"><Link to={jambPackage ? '/my-purchases' : exam === 'WAEC' ? '/jamb-practice?exam=WAEC' : '/jamb-practice'}>{jambPackage ? 'My Purchases' : 'Back to practice'}</Link></Button><div className="flex gap-2">{jambPackage && <Button disabled={!ready || !!error} onClick={() => window.print()}><Download className="mr-2 h-4 w-4" />Download / Save as PDF</Button>}<Button disabled={!ready || !!error} onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />{ready ? jambPackage ? 'Print' : 'Print / Save as PDF' : 'Preparing preview…'}</Button></div></div>
    {jambPackage && data && <nav aria-label="Examination year" className="preview-controls mb-5 flex flex-wrap gap-2"><Button size="sm" variant={year === null ? 'default' : 'outline'} onClick={() => { if (year !== null) { setReady(false); setYear(null); } }}>All years</Button>{pdfYears(data.collections).map(y => <Button key={y} size="sm" variant={year === y ? 'default' : 'outline'} onClick={() => { if (year !== y) { setReady(false); setYear(y); } }}>{y}</Button>)}</nav>}
    {exam === 'WAEC' && <nav aria-label="PDF sections" className="preview-controls mb-5 flex flex-wrap gap-2">
      <Button size="sm" variant={part === 'questions' ? 'default' : 'outline'} aria-pressed={part === 'questions'} onClick={() => setPart('questions')}>{PART_LABELS.questions}</Button>
      {isAdminAuthenticated && <Button size="sm" variant={part === 'answers' ? 'default' : 'outline'} aria-pressed={part === 'answers'} onClick={() => setPart('answers')}>{PART_LABELS.answers}</Button>}
      {isAdminAuthenticated && <Button size="sm" variant={part === 'all' ? 'default' : 'outline'} aria-pressed={part === 'all'} onClick={() => setPart('all')}>{PART_LABELS.all}</Button>}
    </nav>}
    {error && <p role="alert" className="preview-controls text-destructive">{error}</p>}
    {data && <div ref={root} className="preview-paper">
      <header className="mb-8 border-b border-border pb-5"><h1 className="text-2xl font-bold">CampusLink · {name}{!jambPackage && ` Practice Preview — ${PART_LABELS[part]}`}</h1>{!jambPackage && <p className="mt-2 font-semibold">Incomplete preview · Not a complete or official examination product</p>}<p className="mt-2">{data.questions.filter(q => collections.some(c => c.id === q.collection_id)).length} published questions · {collections.length} available subjects</p></header>
      {jambPackage && collections.map((c, index) => {
        const questions = data.questions.filter(q => q.collection_id === c.id);
        return <section key={c.id} className="preview-subject" data-collection-id={c.id}>
          {(index === 0 || collections[index - 1].year !== c.year) && <h2 className="mb-6 text-2xl font-bold">JAMB {c.year}</h2>}
          <h2 className="mb-5 text-xl font-bold">{c.subject}</h2>
          <section className="preview-questions">
            <h3 className="mb-5 text-lg font-bold">PART 1: QUESTIONS</h3>
            {questions.map((q, i) => <article key={q.id} data-question-id={q.id} className="preview-question mb-7">
              <h3 className="mb-2 font-semibold">Question {i + 1}</h3>
              <PreviewReference question={q} data={data} />
              <PreviewRich value={q.body} images={data.images} />
              {q.question_type === 'objective' && <PreviewOptions question={q} images={data.images} />}
            </article>)}
          </section>
          <section className="preview-answers">
            <h3 className="mb-5 text-lg font-bold">PART 2: ANSWERS AND EXPLANATIONS</h3>
            {questions.map((q, i) => {
              const answer = pdfAnswer(q);
              return <article key={q.id} data-question-id={q.id} className="preview-answer mb-5">
                <h4 className="mb-2 font-semibold">Question {i + 1}{answer.option ? ` · Answer ${answer.option}` : ''}</h4>
                {answer.needsReview ? <p className="font-semibold text-destructive">Answer missing — admin review required.</p> : <PreviewRich value={answer.text} images={data.images} />}
                {q.explanation && <div className="mt-3"><p className="mb-1 font-semibold">Explanation</p><PreviewRich value={q.explanation} images={data.images} /></div>}
              </article>;
            })}
          </section>
        </section>;
      })}
      {!jambPackage && part !== 'answers' && collections.map((c, index) => <section key={c.id} className="preview-subject">{jambPackage && (index === 0 || collections[index - 1].year !== c.year) && <h2 className="mb-6 text-2xl font-bold">JAMB {c.year}</h2>}<h2 className="mb-5 text-xl font-bold">{c.subject}</h2>{QUESTION_TYPES.map(t => { const qs = data.questions.filter(q => q.collection_id === c.id && q.question_type === t); if (!qs.length) return null; const all = data.questions.filter(q => q.collection_id === c.id); return <div key={t}>{exam === 'WAEC' && <h3 className="mb-4 text-lg font-semibold">{QUESTION_TYPE_LABELS[t]}</h3>}{qs.map(q => <article key={q.id} className="preview-question mb-7"><h3 className="mb-2 font-semibold">Question {all.indexOf(q) + 1}</h3><PreviewReference question={q} data={data} /><PreviewRich value={q.body} images={data.images} />{t === 'objective' ? <PreviewOptions question={q} images={data.images} /> : <div className="mt-3 space-y-6" aria-hidden="true">{Array.from({ length: 8 }, (_, k) => <div key={k} className="border-b border-border" />)}</div>}</article>)}</div>; })}</section>)}
      {!jambPackage && part !== 'questions' && <section className="preview-answers"><h2 className="mb-6 text-2xl font-bold">Answer keys and explanations</h2>{data.collections.map(c => <section key={c.id} className="preview-subject"><h3 className="mb-5 text-xl font-bold">{c.subject}</h3>{data.questions.filter(q => q.collection_id === c.id).map((q, i) => <article key={q.id} className="preview-answer mb-5"><h4 className="mb-2 font-semibold">Question {i + 1} · {q.question_type === 'objective' ? `Answer ${q.correct_option}` : `${QUESTION_TYPE_LABELS[q.question_type as 'theory']} — suggested answer / marking guide`}</h4><PreviewRich value={q.explanation} images={data.images} /></article>)}</section>)}</section>}
    </div>}
  </main>;
}
