import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { normalizeRich } from '@/lib/richText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RichTextEditor } from '@/components/RichTextEditor';
import { RichTextView } from '@/components/RichTextView';
import { Badge } from '@/components/ui/badge';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';

type Chapter = Tables<'jamb_novel_chapters'>;
const blank = { title: '', position: 1, summary: '', important_events: '', characters: '', themes: '', key_lessons: '', revision_notes: '', status: 'draft' };

export default function AdminNovelChapters() {
  const { id = '' } = useParams();
  const { toast } = useToast();
  const [novel, setNovel] = useState<Tables<'jamb_novels'> | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [n, c] = await Promise.all([
      supabase.from('jamb_novels').select('*').eq('id', id).maybeSingle(),
      supabase.from('jamb_novel_chapters').select('*').eq('novel_id', id).order('position').order('created_at'),
    ]);
    if (n.error || c.error) toast({ title: 'Could not load chapters', description: toUserMessage(n.error ?? c.error), variant: 'destructive' });
    setNovel(n.data ?? null); setChapters(c.data ?? []);
  };
  useEffect(() => { void load(); }, [id]);
  const reset = () => { setEditing(null); setForm({ ...blank, position: chapters.length + 1 }); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !Number.isInteger(form.position) || form.position < 1) return toast({ title: 'Enter a chapter title and valid position', variant: 'destructive' });
    const payload = {
      title: form.title.trim(), position: form.position,
      summary: normalizeRich(form.summary) || null, important_events: normalizeRich(form.important_events) || null,
      characters: normalizeRich(form.characters) || null, themes: normalizeRich(form.themes) || null,
      key_lessons: normalizeRich(form.key_lessons) || null, revision_notes: normalizeRich(form.revision_notes) || null,
      status: form.status, updated_at: new Date().toISOString(),
    };
    setSaving(true);
    const { error } = editing ? await supabase.from('jamb_novel_chapters').update(payload).eq('id', editing) : await supabase.from('jamb_novel_chapters').insert({ ...payload, novel_id: id });
    setSaving(false);
    if (error) return toast({ title: 'Could not save chapter', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: editing ? 'Chapter updated' : 'Chapter added' }); reset(); await load();
  };
  const edit = (chapter: Chapter) => {
    setEditing(chapter.id);
    setForm({ title: chapter.title, position: chapter.position, summary: chapter.summary ?? '', important_events: chapter.important_events ?? '', characters: chapter.characters ?? '', themes: chapter.themes ?? '', key_lessons: chapter.key_lessons ?? '', revision_notes: chapter.revision_notes ?? '', status: chapter.status });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (chapter: Chapter) => {
    if (!confirm(`Delete Chapter ${chapter.position}: ${chapter.title}? Its questions will be retained as mixed-novel questions.`)) return;
    const { error } = await supabase.from('jamb_novel_chapters').delete().eq('id', chapter.id);
    if (error) return toast({ title: 'Could not delete chapter', description: toUserMessage(error), variant: 'destructive' });
    await load();
  };
  const move = async (chapter: Chapter, direction: -1 | 1) => {
    const index = chapters.findIndex(c => c.id === chapter.id);
    const other = chapters[index + direction];
    if (!other) return;
    const [a, b] = await Promise.all([
      supabase.from('jamb_novel_chapters').update({ position: other.position, updated_at: new Date().toISOString() }).eq('id', chapter.id),
      supabase.from('jamb_novel_chapters').update({ position: chapter.position, updated_at: new Date().toISOString() }).eq('id', other.id),
    ]);
    if (a.error || b.error) return toast({ title: 'Could not reorder chapters', description: toUserMessage(a.error ?? b.error), variant: 'destructive' });
    await load();
  };
  const toggle = async (chapter: Chapter) => {
    const { error } = await supabase.from('jamb_novel_chapters').update({ status: chapter.status === 'published' ? 'draft' : 'published', updated_at: new Date().toISOString() }).eq('id', chapter.id);
    if (error) return toast({ title: 'Could not update publication', description: toUserMessage(error), variant: 'destructive' });
    await load();
  };
  const list = useAdminList(chapters, { scope: id, search: c => [c.title, c.summary, c.themes], fields: [{ key: 'status', label: 'Status', get: c => c.status }] });
  const fields = [['summary', 'Chapter summary'], ['important_events', 'Important events'], ['characters', 'Characters introduced or featured'], ['themes', 'Important themes'], ['key_lessons', 'Key lessons and takeaways'], ['revision_notes', 'Chapter-specific revision notes']] as const;

  return <div className="space-y-6">
    <Link to="/admin/jamb-novel" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" />JAMB Novel Manager</Link>
    <div><h1 className="text-2xl font-bold text-foreground">Chapters{novel ? ` — ${novel.title}` : ''}</h1><p className="mt-1 text-sm text-muted-foreground">Add, edit, reorder and publish verified chapter content.</p></div>
    <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card p-4"><h2 className="font-semibold">{editing ? 'Edit chapter' : 'Add chapter'}</h2><div className="grid gap-3 sm:grid-cols-3"><div className="space-y-2 sm:col-span-2"><Label htmlFor="chapter-title">Chapter title</Label><Input id="chapter-title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="chapter-position">Position</Label><Input id="chapter-position" type="number" min={1} value={form.position} onChange={e => setForm({ ...form, position: Number(e.target.value) })} /></div></div><div className="space-y-2"><Label htmlFor="chapter-status">Publication status</Label><Select value={form.status} onValueChange={status => setForm({ ...form, status })}><SelectTrigger id="chapter-status" className="sm:w-60"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="published">Published</SelectItem></SelectContent></Select></div>{fields.map(([key, label]) => <div className="space-y-2" key={key}><Label htmlFor={`chapter-${key}`}>{label}</Label><RichTextEditor id={`chapter-${key}`} ariaLabel={label} imageFolder={`novels/${id}`} minHeight={100} value={form[key]} onChange={value => setForm(f => ({ ...f, [key]: value }))} /></div>)}<div className="flex gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update chapter' : 'Save chapter'}</Button>{editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}</div></form>
    <section className="space-y-3"><h2 className="font-semibold">Saved chapters ({chapters.length})</h2><AdminFilterBar list={list} />{list.total === 0 && <p className="text-sm text-muted-foreground">No chapters yet.</p>}{list.items.map(chapter => <article key={chapter.id} className="rounded-xl border border-border bg-card p-4"><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">Chapter {chapter.position}: {chapter.title}</h3><Badge variant={chapter.status === 'published' ? 'secondary' : 'outline'}>{chapter.status}</Badge></div>{chapter.summary && <RichTextView value={chapter.summary} className="mt-2 line-clamp-3 text-sm text-muted-foreground" />}</div><div className="flex shrink-0 flex-wrap justify-end gap-1"><Button size="icon" variant="ghost" aria-label="Move chapter up" disabled={chapters[0]?.id === chapter.id} onClick={() => void move(chapter, -1)}><ArrowUp className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label="Move chapter down" disabled={chapters[chapters.length - 1]?.id === chapter.id} onClick={() => void move(chapter, 1)}><ArrowDown className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label="Edit chapter" onClick={() => edit(chapter)}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label="Delete chapter" onClick={() => void remove(chapter)}><Trash2 className="h-4 w-4" /></Button></div></div><Button className="mt-3" size="sm" variant="outline" onClick={() => void toggle(chapter)}>{chapter.status === 'published' ? 'Unpublish' : 'Publish'}</Button></article>)}<AdminPagination list={list} /></section>
  </div>;
}
