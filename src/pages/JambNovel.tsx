import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { applicabilityLabel } from '@/lib/novels';
import { ArrowLeft, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RichTextView } from '@/components/RichTextView';
import NovelPractice from '@/components/NovelPractice';
import { novelQuizRequest } from '@/lib/novelQuiz';

type Section = 'overview' | 'chapters' | 'characters' | 'themes' | 'practice';
const sectionLabels: [Section, string][] = [['overview', 'Overview'], ['chapters', 'Chapters'], ['characters', 'Characters'], ['themes', 'Themes & Lessons'], ['practice', 'Practice & History']];

export default function JambNovel() {
  const navigate = useNavigate();
  const { id: previewId } = useParams();
  const [novel, setNovel] = useState<Tables<'jamb_novels'> | null>(null);
  const [chapters, setChapters] = useState<Tables<'jamb_novel_chapters'>[]>([]);
  const [cover, setCover] = useState('');
  const [images, setImages] = useState<Record<string, string>>({});
  const [section, setSection] = useState<Section>('overview');
  const [expanded, setExpanded] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data: found, error: novelError } = await supabase.from('jamb_novels').select('*').eq('id', previewId).maybeSingle();
      if (novelError) throw novelError;
      setNovel(found);
      if (!found) { setChapters([]); setCover(''); setImages({}); return; }
      const [chapterResult, assets] = await Promise.all([
        supabase.from('jamb_novel_chapters').select('*').eq('novel_id', found.id).order('position').order('created_at'),
        novelQuizRequest({ action: 'assets', novelId: found.id }),
      ]);
      if (chapterResult.error) throw chapterResult.error;
      setChapters(chapterResult.data ?? []);
      setCover(assets.coverUrl ?? '');
      setImages(assets.images);
    } catch (e) { setError(toUserMessage(e)); }
    finally { setLoading(false); }
  }, [previewId]);
  useEffect(() => { void load(); }, [load]);

  const PreviewRich = ({ value, className = '' }: { value: string; className?: string }) => {
    const html = value.replace(/<img\b[^>]*>/gi, (tag) => {
      const path = tag.match(/data-path=["']([^"']+)["']/i)?.[1];
      return path && images[path] ? tag.replace(/data-path=(["'])[^"']+\1/i, '').replace(/\/?>$/, ` src="${images[path]}">`) : '';
    });
    return <RichTextView value={html} className={className} />;
  };

  const chapterFields = (chapter: Tables<'jamb_novel_chapters'>) => [
    ['Chapter summary', chapter.summary], ['Important events', chapter.important_events], ['Characters introduced or featured', chapter.characters],
    ['Important themes', chapter.themes], ['Key lessons and takeaways', chapter.key_lessons], ['Chapter-specific revision notes', chapter.revision_notes],
  ].filter((entry): entry is [string, string] => !!entry[1]);

  return <main className="mx-auto max-w-5xl space-y-5 px-4 pb-24 pt-6">
    <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate('/novels')}><ArrowLeft className="mr-1 h-4 w-4" />Novels</Button>
    {loading ? <p className="py-12 text-center text-sm text-muted-foreground">Loading novel study centre…</p> : error ? <div role="alert" className="rounded-lg border border-destructive p-4 text-sm text-destructive"><p>{error}</p><Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>Try again</Button></div> : !novel ? <section className="rounded-xl border border-border bg-card p-8 text-center"><BookOpen className="mx-auto h-12 w-12 text-primary" /><h1 className="mt-4 text-xl font-bold">Novel not available</h1><p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground">This novel has not been published yet. Browse the Novels library for available texts.</p><Badge className="mt-4" variant="secondary">Free for registered users</Badge></section> : <>
      <header className="rounded-xl border border-border bg-card p-5"><div className="flex flex-col gap-5 sm:flex-row"><div className="flex h-44 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted sm:w-36">{cover ? <img src={cover} alt={`Authorised cover of ${novel.title}`} className="h-full w-full object-contain" /> : <BookOpen className="h-14 w-14 text-primary" />}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2">{applicabilityLabel(novel.exam_applicability) && <Badge variant="secondary" aria-label={`Examination: ${applicabilityLabel(novel.exam_applicability)}`}>{applicabilityLabel(novel.exam_applicability)}</Badge>}<Badge variant="outline">Free</Badge>{novel.status === 'draft' && <Badge variant="outline">Admin preview · Draft</Badge>}</div><h1 className="mt-3 text-2xl font-bold text-card-foreground">{novel.title}</h1><p className="mt-1 text-sm text-muted-foreground">{novel.author ? `Author: ${novel.author}` : 'Author information has not yet been supplied.'}</p>{applicabilityLabel(novel.exam_applicability) && <p className="mt-2 text-sm font-medium text-foreground">Examination applicability: {applicabilityLabel(novel.exam_applicability)}</p>}<p className="mt-3 text-sm text-muted-foreground">Study the verified overview, chapter notes, characters and themes, then practise with original administrator-managed questions.</p></div></div></header>
      <nav aria-label="Novel study sections" className="flex gap-2 overflow-x-auto pb-1">{sectionLabels.map(([key, label]) => <Button key={key} size="sm" variant={section === key ? 'default' : 'outline'} aria-pressed={section === key} onClick={() => setSection(key)}>{label}</Button>)}</nav>
      {section === 'overview' && <section className="space-y-5 rounded-xl border border-border bg-card p-5"><div><h2 className="text-lg font-semibold">Novel Overview</h2>{novel.overview ? <PreviewRich value={novel.overview} className="mt-3 text-sm text-muted-foreground" /> : <p className="mt-3 text-sm text-muted-foreground">No verified overview has been added yet.</p>}</div><div className="border-t border-border pt-4"><h2 className="text-lg font-semibold">Study Instructions</h2>{novel.study_instructions ? <PreviewRich value={novel.study_instructions} className="mt-3 text-sm text-muted-foreground" /> : <p className="mt-3 text-sm text-muted-foreground">No study instructions have been added yet.</p>}</div></section>}
      {section === 'chapters' && <section className="space-y-3"><h2 className="text-lg font-semibold">Chapter-by-Chapter Summaries</h2>{chapters.length === 0 ? <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">No verified chapters have been published yet.</p> : chapters.map(chapter => { const open = expanded.includes(chapter.id); const fields = chapterFields(chapter); return <article key={chapter.id} className="overflow-hidden rounded-xl border border-border bg-card"><button type="button" className="flex w-full items-center justify-between gap-3 p-4 text-left" aria-expanded={open} onClick={() => setExpanded(ids => open ? ids.filter(id => id !== chapter.id) : [...ids, chapter.id])}><span className="font-semibold">Chapter {chapter.position}: {chapter.title}</span>{open ? <ChevronUp className="h-5 w-5 shrink-0" /> : <ChevronDown className="h-5 w-5 shrink-0" />}</button>{open && <div className="space-y-5 border-t border-border p-4">{fields.length ? fields.map(([label, value]) => <div key={label}><h3 className="mb-2 font-semibold text-primary">{label}</h3><PreviewRich value={value} className="text-sm text-muted-foreground" /></div>) : <p className="text-sm text-muted-foreground">No chapter notes have been added yet.</p>}<Button size="sm" variant="outline" onClick={() => setSection('practice')}>Go to chapter practice</Button></div>}</article>; })}</section>}
      {section === 'characters' && <section className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">Characters and Relationships</h2>{novel.characters_content ? <PreviewRich value={novel.characters_content} className="mt-3 text-sm text-muted-foreground" /> : <p className="mt-3 text-sm text-muted-foreground">No verified character notes have been added yet.</p>}</section>}
      {section === 'themes' && <section className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">Themes and Literary Lessons</h2>{novel.themes_content ? <PreviewRich value={novel.themes_content} className="mt-3 text-sm text-muted-foreground" /> : <p className="mt-3 text-sm text-muted-foreground">No verified themes or literary lessons have been added yet.</p>}</section>}
      {section === 'practice' && <NovelPractice novel={novel} chapters={chapters.filter(c => c.status === 'published')} />}
    </>}
  </main>;
}
