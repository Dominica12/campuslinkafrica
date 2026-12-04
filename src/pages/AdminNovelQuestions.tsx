import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { normalizeRich } from '@/lib/richText';
import { NOVEL_CATEGORIES } from '@/lib/novelQuiz';
import { novelQuestionError } from '@/lib/novelContent';
import type { OptionKey } from '@/lib/questionCollections';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RichTextEditor } from '@/components/RichTextEditor';
import { RichTextView } from '@/components/RichTextView';
import { AnswerOptionEditor } from '@/components/AnswerOptionEditor';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';

type Question = Tables<'jamb_novel_questions'>;
const keys = ['A', 'B', 'C', 'D'] as const;
const blank = { chapter_id: null as string | null, category: 'general_revision', difficulty: 'medium', body: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', explanation: '', position: 1, status: 'draft' };

export default function AdminNovelQuestions() {
  const { id = '' } = useParams();
  const { toast } = useToast();
  const [novel, setNovel] = useState<Tables<'jamb_novels'> | null>(null);
  const [chapters, setChapters] = useState<Tables<'jamb_novel_chapters'>[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [activeOption, setActiveOption] = useState<OptionKey | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [n, c, q] = await Promise.all([
      supabase.from('jamb_novels').select('*').eq('id', id).maybeSingle(),
      supabase.from('jamb_novel_chapters').select('*').eq('novel_id', id).order('position'),
      supabase.from('jamb_novel_questions').select('*').eq('novel_id', id).order('position').order('created_at'),
    ]);
    if (n.error || c.error || q.error) toast({ title: 'Could not load novel questions', description: toUserMessage(n.error ?? c.error ?? q.error), variant: 'destructive' });
    setNovel(n.data ?? null); setChapters(c.data ?? []); setQuestions(q.data ?? []);
  };
  useEffect(() => { void load(); }, [id]);
  const reset = () => { setEditing(null); setActiveOption(null); setForm({ ...blank, position: questions.length + 1 }); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = novelQuestionError(form);
    if (validationError) return toast({ title: validationError, variant: 'destructive' });
    const payload = {
      chapter_id: form.chapter_id, category: form.category, difficulty: form.difficulty,
      body: normalizeRich(form.body), option_a: normalizeRich(form.option_a), option_b: normalizeRich(form.option_b),
      option_c: normalizeRich(form.option_c), option_d: normalizeRich(form.option_d), correct_option: form.correct_option,
      explanation: normalizeRich(form.explanation) || null, position: form.position, status: form.status, updated_at: new Date().toISOString(),
    };
    setSaving(true);
    const { error } = editing ? await supabase.from('jamb_novel_questions').update(payload).eq('id', editing) : await supabase.from('jamb_novel_questions').insert({ ...payload, novel_id: id });
    setSaving(false);
    if (error) return toast({ title: 'Could not save question', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: editing ? 'Question updated' : 'Question added' }); reset(); await load();
  };
  const edit = (question: Question) => {
    setEditing(question.id); setActiveOption(null);
    setForm({ chapter_id: question.chapter_id, category: question.category, difficulty: question.difficulty, body: question.body, option_a: question.option_a, option_b: question.option_b, option_c: question.option_c, option_d: question.option_d, correct_option: question.correct_option, explanation: question.explanation ?? '', position: question.position, status: question.status });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (question: Question) => {
    if (!confirm('Delete this novel practice question? Existing completed quiz snapshots will be preserved.')) return;
    const { error } = await supabase.from('jamb_novel_questions').delete().eq('id', question.id);
    if (error) return toast({ title: 'Could not delete question', description: toUserMessage(error), variant: 'destructive' });
    await load();
  };
  const toggle = async (question: Question) => {
    const { error } = await supabase.from('jamb_novel_questions').update({ status: question.status === 'published' ? 'draft' : 'published', updated_at: new Date().toISOString() }).eq('id', question.id);
    if (error) return toast({ title: 'Could not update publication', description: toUserMessage(error), variant: 'destructive' });
    await load();
  };
  const list = useAdminList(questions, { scope: id, search: q => [q.body, q.explanation], fields: [
    { key: 'status', label: 'Status', get: q => q.status },
    { key: 'category', label: 'Category', get: q => q.category },
    { key: 'difficulty', label: 'Difficulty', get: q => q.difficulty },
    { key: 'chapter', label: 'Chapter', get: q => q.chapter_id ?? 'mixed', options: [{ value: 'mixed', label: 'Mixed / unassigned' }, ...chapters.map(c => ({ value: c.id, label: `Chapter ${c.position}: ${c.title}` }))] },
  ] });

  return <div className="space-y-6">
    <Link to="/admin/jamb-novel" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" />JAMB Novel Manager</Link>
    <div><h1 className="text-2xl font-bold text-foreground">Novel Practice Questions{novel ? ` — ${novel.title}` : ''}</h1><p className="mt-1 text-sm text-muted-foreground">Create original questions from verified source material. Every question needs four options, one correct answer and a clear explanation.</p></div>
    <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card p-4"><h2 className="font-semibold">{editing ? 'Edit question' : 'Add question'}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><div className="space-y-2"><Label htmlFor="question-chapter">Chapter</Label><Select value={form.chapter_id ?? 'mixed'} onValueChange={value => setForm({ ...form, chapter_id: value === 'mixed' ? null : value })}><SelectTrigger id="question-chapter"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="mixed">Mixed / unassigned</SelectItem>{chapters.map(c => <SelectItem key={c.id} value={c.id}>Chapter {c.position}: {c.title}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="question-category">Category</Label><Select value={form.category} onValueChange={category => setForm({ ...form, category })}><SelectTrigger id="question-category"><SelectValue /></SelectTrigger><SelectContent>{NOVEL_CATEGORIES.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="question-difficulty">Difficulty</Label><Select value={form.difficulty} onValueChange={difficulty => setForm({ ...form, difficulty })}><SelectTrigger id="question-difficulty"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="easy">Easy</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="hard">Hard</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label htmlFor="question-position">Position</Label><Input id="question-position" type="number" min={1} value={form.position} onChange={e => setForm({ ...form, position: Number(e.target.value) })} /></div><div className="space-y-2"><Label htmlFor="question-status">Publication status</Label><Select value={form.status} onValueChange={status => setForm({ ...form, status })}><SelectTrigger id="question-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="published">Published</SelectItem></SelectContent></Select></div></div>
      <div className="space-y-2"><Label htmlFor="novel-question-body">Question</Label><RichTextEditor id="novel-question-body" ariaLabel="Novel question" imageFolder={`novels/${id}`} value={form.body} onChange={body => setForm(f => ({ ...f, body }))} /></div>
      <RadioGroup value={form.correct_option} onValueChange={correct_option => setForm({ ...form, correct_option })} className="space-y-2"><p className="text-sm text-muted-foreground">Fill all four options and select the correct answer.</p>{keys.map(key => { const field = `option_${key.toLowerCase()}` as 'option_a'; return <div key={key} className="flex min-w-0 items-start gap-2"><RadioGroupItem value={key} id={`novel-correct-${key}`} aria-label={`Mark ${key} correct`} /><Label htmlFor={`novel-correct-${key}`} className="w-5 shrink-0">{key}</Label><AnswerOptionEditor option={key} value={form[field]} active={activeOption === key} onActivate={() => setActiveOption(current => current === key ? null : key)} onFocus={() => setActiveOption(current => current === key ? key : null)} onChange={value => setForm(f => ({ ...f, [field]: value }))} imageFolder={`novels/${id}`} /></div>; })}</RadioGroup>
      <div className="space-y-2"><Label htmlFor="novel-question-explanation">Explanation</Label><RichTextEditor id="novel-question-explanation" ariaLabel="Answer explanation" imageFolder={`novels/${id}`} minHeight={90} value={form.explanation} onChange={explanation => setForm(f => ({ ...f, explanation }))} /></div>
      <div className="flex gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update question' : 'Save question'}</Button>{editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}</div>
    </form>
    <section className="space-y-3"><h2 className="font-semibold">Saved questions ({questions.length})</h2><AdminFilterBar list={list} />{list.total === 0 && <p className="text-sm text-muted-foreground">No questions yet.</p>}{list.items.map(question => <article key={question.id} className="rounded-xl border border-border bg-card p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge variant={question.status === 'published' ? 'secondary' : 'outline'}>{question.status}</Badge><Badge variant="outline">{NOVEL_CATEGORIES.find(([key]) => key === question.category)?.[1]}</Badge><Badge variant="outline" className="capitalize">{question.difficulty}</Badge></div><div className="mt-2 flex gap-2"><span className="font-semibold">{question.position}.</span><RichTextView value={question.body} className="min-w-0" /></div></div><div className="flex shrink-0 gap-1"><Button size="icon" variant="ghost" aria-label="Edit novel question" onClick={() => edit(question)}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label="Delete novel question" onClick={() => void remove(question)}><Trash2 className="h-4 w-4" /></Button></div></div><ul className="mt-3 space-y-1">{keys.map(key => { const value = question[`option_${key.toLowerCase()}` as 'option_a']; return <li key={key} className={`grid grid-cols-[1.25rem_minmax(0,1fr)_1rem] gap-1 text-sm ${question.correct_option === key ? 'text-primary' : 'text-muted-foreground'}`}><span>{key}.</span><RichTextView value={value} />{question.correct_option === key && <span aria-label="Correct answer">✓</span>}</li>; })}</ul><div className="mt-3 flex flex-wrap items-center gap-2"><Button size="sm" variant="outline" onClick={() => void toggle(question)}>{question.status === 'published' ? 'Unpublish' : 'Publish'}</Button><span className="text-xs text-muted-foreground">{question.chapter_id ? chapters.find(c => c.id === question.chapter_id)?.title ?? 'Chapter unavailable' : 'Mixed / unassigned'}</span></div></article>)}<AdminPagination list={list} /></section>
  </div>;
}
