import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Eye, FileQuestion, ImagePlus, Layers3, Pencil, Plus, Trash2, X } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { APPLICABILITY_OPTIONS, applicabilityLabel, canPublishNovel } from '@/lib/novels';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';

type Novel = Tables<'jamb_novels'>;
const blank = { title: '', slug: '', exam_year: 2027, author: '', overview: '', study_instructions: '', characters_content: '', themes_content: '', status: 'draft', exam_applicability: '' };
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export default function AdminJambNovel() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [novels, setNovels] = useState<Novel[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftId, setDraftId] = useState(crypto.randomUUID());
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPath, setCoverPath] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});

  const load = async () => {
    const { data, error } = await supabase.from('jamb_novels').select('*').order('exam_year', { ascending: false }).order('title');
    if (error) return toast({ title: 'Could not load novels', description: toUserMessage(error), variant: 'destructive' });
    setNovels(data ?? []);
    const paths = (data ?? []).map(n => n.cover_path).filter(Boolean) as string[];
    if (paths.length) {
      const { data: signed } = await supabase.storage.from('novel-covers').createSignedUrls(paths, 3600);
      setCoverUrls(Object.fromEntries((signed ?? []).filter(s => s.path && s.signedUrl).map(s => [s.path as string, s.signedUrl as string])));
    } else setCoverUrls({});
  };
  useEffect(() => { void load(); }, []);

  const reset = () => {
    setEditing(null); setDraftId(crypto.randomUUID()); setForm(blank); setCoverFile(null); setCoverPath(null); setCoverPreview('');
  };
  const edit = (novel: Novel) => {
    setEditing(novel.id);
    setForm({ title: novel.title, slug: novel.slug, exam_year: novel.exam_year, author: novel.author ?? '', overview: novel.overview ?? '', study_instructions: novel.study_instructions ?? '', characters_content: novel.characters_content ?? '', themes_content: novel.themes_content ?? '', status: novel.status, exam_applicability: novel.exam_applicability ?? '' });
    setCoverFile(null); setCoverPath(novel.cover_path); setCoverPreview(novel.cover_path ? coverUrls[novel.cover_path] ?? '' : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const chooseCover = (file?: File) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast({ title: 'Use a PNG, JPG, WEBP or GIF image', variant: 'destructive' });
    if (file.size > 5 * 1024 * 1024) return toast({ title: 'Cover image must be 5MB or smaller', variant: 'destructive' });
    setCoverFile(file); setCoverPreview(URL.createObjectURL(file));
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) return toast({ title: 'Enter a title and a lowercase URL slug, such as wounds-to-wings-2027', variant: 'destructive' });
    if (!Number.isInteger(form.exam_year) || form.exam_year < 2000) return toast({ title: 'Enter a valid examination year', variant: 'destructive' });
    if (!canPublishNovel(form.status, form.exam_applicability)) return toast({ title: 'Select the examination applicability (JAMB, WAEC or Both) before publishing', variant: 'destructive' });
    setSaving(true);
    const id = editing ?? draftId;
    const oldPath = editing ? novels.find(n => n.id === editing)?.cover_path ?? null : null;
    let nextCover = coverPath;
    if (coverFile) {
      const extension = coverFile.name.split('.').pop()?.toLowerCase() || 'png';
      nextCover = `${id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from('novel-covers').upload(nextCover, coverFile, { contentType: coverFile.type });
      if (error) { setSaving(false); return toast({ title: 'Cover upload failed', description: toUserMessage(error), variant: 'destructive' }); }
    }
    const payload = {
      title: form.title.trim(), slug: form.slug, exam_year: form.exam_year, author: form.author.trim() || null,
      overview: normalizeRich(form.overview) || null, study_instructions: normalizeRich(form.study_instructions) || null,
      characters_content: normalizeRich(form.characters_content) || null, themes_content: normalizeRich(form.themes_content) || null,
      status: form.status, exam_applicability: form.exam_applicability || null, cover_path: nextCover, updated_at: new Date().toISOString(),
    };
    const { error } = editing
      ? await supabase.from('jamb_novels').update(payload).eq('id', editing)
      : await supabase.from('jamb_novels').insert({ ...payload, id });
    if (error) {
      if (coverFile && nextCover) await supabase.storage.from('novel-covers').remove([nextCover]);
      setSaving(false); return toast({ title: 'Could not save novel', description: toUserMessage(error), variant: 'destructive' });
    }
    if (oldPath && oldPath !== nextCover) await supabase.storage.from('novel-covers').remove([oldPath]);
    setSaving(false); toast({ title: editing ? 'Novel updated' : 'Novel created' });
    setEditing(id); setCoverFile(null); setCoverPath(nextCover); setCoverPreview(nextCover ? coverPreview : ''); await load();
  };
  const remove = async (novel: Novel) => {
    if (!confirm(`Delete ${novel.title}? Its chapters and questions will be deleted. Students' completed quiz history will be preserved.`)) return;
    const { error } = await supabase.from('jamb_novels').delete().eq('id', novel.id);
    if (error) return toast({ title: 'Could not delete novel', description: toUserMessage(error), variant: 'destructive' });
    if (novel.cover_path) await supabase.storage.from('novel-covers').remove([novel.cover_path]);
    if (editing === novel.id) reset();
    toast({ title: 'Novel deleted' }); await load();
  };
  const list = useAdminList(novels, { search: n => [n.title, n.author, n.slug], fields: [{ key: 'status', label: 'Status', get: n => n.status }, { key: 'exam', label: 'Examination', get: n => applicabilityLabel(n.exam_applicability) ?? 'Not set' }] });
  const folder = `novels/${editing ?? draftId}`;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-foreground">Novel Manager</h1><p className="mt-1 text-sm text-muted-foreground">Manage verified, authorised novel content. Drafts are not visible to students.</p></div><Button variant="outline" onClick={reset}><Plus className="mr-1 h-4 w-4" />New novel</Button></div>
    <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{editing ? 'Edit novel' : 'Add a novel'}</h2>{editing && <Button type="button" variant="ghost" size="sm" onClick={() => navigate(`/novels/${editing}`)}><Eye className="mr-1 h-4 w-4" />Preview</Button>}</div>
      <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="novel-title">Novel title</Label><Input id="novel-title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="novel-slug">URL slug</Label><Input id="novel-slug" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="wounds-to-wings-2027" /></div><div className="space-y-2"><Label htmlFor="novel-year">Exam year</Label><Input id="novel-year" type="number" min={2000} value={form.exam_year} onChange={e => setForm({ ...form, exam_year: Number(e.target.value) })} /></div><div className="space-y-2"><Label htmlFor="novel-author">Author</Label><Input id="novel-author" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="novel-applicability">Examination applicability</Label><Select value={form.exam_applicability || undefined} onValueChange={exam_applicability => setForm({ ...form, exam_applicability })}><SelectTrigger id="novel-applicability"><SelectValue placeholder="Select JAMB, WAEC or Both" /></SelectTrigger><SelectContent>{APPLICABILITY_OPTIONS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Required before publishing.</p></div><div className="space-y-2"><Label htmlFor="novel-status">Publication status</Label><Select value={form.status} onValueChange={status => setForm({ ...form, status })}><SelectTrigger id="novel-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="published">Published</SelectItem></SelectContent></Select></div></div>
      <div className="space-y-2"><Label htmlFor="novel-cover">Authorised book cover (optional)</Label>{coverPreview ? <div className="flex flex-wrap items-start gap-3"><img src={coverPreview} alt="Book cover preview" className="h-44 w-36 rounded-md border border-border object-contain" /><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('novel-cover')?.click()}><ImagePlus className="mr-1 h-4 w-4" />Replace</Button><Button type="button" variant="outline" size="sm" onClick={() => { setCoverFile(null); setCoverPath(null); setCoverPreview(''); }}><X className="mr-1 h-4 w-4" />Remove</Button></div></div> : <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('novel-cover')?.click()}><ImagePlus className="mr-1 h-4 w-4" />Upload cover</Button>}<input id="novel-cover" className="hidden" type="file" accept={IMAGE_TYPES.join(',')} onChange={e => { chooseCover(e.target.files?.[0]); e.target.value = ''; }} /><p className="text-xs text-muted-foreground">Upload only an authorised image. PNG, JPG, WEBP or GIF, up to 5MB.</p></div>
      {([['overview', 'Novel overview'], ['study_instructions', 'Study instructions'], ['characters_content', 'Characters and relationships'], ['themes_content', 'Themes and literary lessons']] as const).map(([key, label]) => <div className="space-y-2" key={key}><Label htmlFor={`novel-${key}`}>{label}</Label><RichTextEditor id={`novel-${key}`} ariaLabel={label} imageFolder={folder} minHeight={120} value={form[key]} onChange={value => setForm(f => ({ ...f, [key]: value }))} /></div>)}
      <div className="flex gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update novel' : 'Create novel'}</Button>{editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}</div>
    </form>
    <section className="space-y-3"><h2 className="font-semibold">Saved novels ({novels.length})</h2><AdminFilterBar list={list} />{list.total === 0 && <p className="text-sm text-muted-foreground">No matching novels.</p>}<div className="grid gap-3 lg:grid-cols-2">{list.items.map(novel => <article key={novel.id} className="rounded-xl border border-border bg-card p-4"><div className="flex items-start gap-3"><div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">{novel.cover_path && coverUrls[novel.cover_path] ? <img src={coverUrls[novel.cover_path]} alt="" className="h-full w-full object-contain" /> : <BookOpen className="h-7 w-7 text-primary" />}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{novel.title}</h3><Badge variant={novel.status === 'published' ? 'secondary' : 'outline'}>{novel.status}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{novel.exam_year}{novel.author ? ` · ${novel.author}` : ' · Author not supplied'}</p></div></div><div className="mt-4 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => navigate(`/admin/jamb-novel/${novel.id}/chapters`)}><Layers3 className="mr-1 h-4 w-4" />Chapters</Button><Button size="sm" variant="outline" onClick={() => navigate(`/admin/jamb-novel/${novel.id}/questions`)}><FileQuestion className="mr-1 h-4 w-4" />Questions</Button><Button size="sm" variant="outline" onClick={() => navigate(`/jamb/novel?novel=${novel.id}`)}><Eye className="mr-1 h-4 w-4" />Preview</Button><Button size="sm" variant="outline" onClick={() => edit(novel)}><Pencil className="mr-1 h-4 w-4" />Edit</Button><Button size="sm" variant="ghost" className="text-destructive" onClick={() => void remove(novel)}><Trash2 className="mr-1 h-4 w-4" />Delete</Button></div></article>)}</div><AdminPagination list={list} /></section>
  </div>;
}
