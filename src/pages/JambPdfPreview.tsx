import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { previewRequest, type PreviewData } from '@/lib/jambPreview';
import { PreviewOptions, PreviewReference, PreviewRich } from '@/components/PreviewQuestionContent';
import './jamb-preview.css';

export default function JambPdfPreview() {
  const [data, setData] = useState<PreviewData | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { const title = document.title; document.title = 'CampusLink JAMB 2025 — Incomplete Practice Preview'; return () => { document.title = title; }; }, []);
  useEffect(() => { previewRequest({ action: 'pdf' }).then(setData).catch(e => setError(e.message)); }, []);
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
  }, [data]);
  return <main className="preview-pdf mx-auto max-w-4xl px-4 py-6 pb-24">
    <div className="preview-controls mb-5 flex flex-wrap items-center justify-between gap-3"><Button asChild variant="outline"><Link to="/jamb-practice">Back to practice</Link></Button><div><p className="mb-2 text-sm text-muted-foreground">Choose “Save as PDF” in the print dialog.</p><Button disabled={!ready || !!error} onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />{ready ? 'Print / Save as PDF' : 'Preparing preview…'}</Button></div></div>
    {error && <p role="alert" className="preview-controls text-destructive">{error}</p>}
    {data && <div ref={root} className="preview-paper">
      <header className="mb-8 border-b border-border pb-5"><h1 className="text-2xl font-bold">CampusLink · JAMB 2025 Practice Preview</h1><p className="mt-2 font-semibold">Incomplete preview · Not a complete or official examination product</p><p className="mt-2">{data.questions.length} published questions · {data.collections.length} available subjects</p></header>
      {data.collections.map(c => <section key={c.id} className="preview-subject"><h2 className="mb-5 text-xl font-bold">{c.subject}</h2>{data.questions.filter(q => q.collection_id === c.id).map((q, i) => <article key={q.id} className="preview-question mb-7"><h3 className="mb-2 font-semibold">Question {i + 1}</h3><PreviewReference question={q} data={data} /><PreviewRich value={q.body} images={data.images} /><PreviewOptions question={q} images={data.images} /></article>)}</section>)}
      <section className="preview-answers"><h2 className="mb-6 text-2xl font-bold">Answer keys and explanations</h2>{data.collections.map(c => <section key={c.id} className="preview-subject"><h3 className="mb-5 text-xl font-bold">{c.subject}</h3>{data.questions.filter(q => q.collection_id === c.id).map((q, i) => <article key={q.id} className="preview-answer mb-5"><h4 className="mb-2 font-semibold">Question {i + 1} · Answer {q.correct_option}</h4><PreviewRich value={q.explanation} images={data.images} /></article>)}</section>)}</section>
    </div>}
  </main>;
}