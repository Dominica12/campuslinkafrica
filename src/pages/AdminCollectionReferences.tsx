import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { referenceSchema } from '@/lib/questionCollections';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/RichTextEditor';
import { RichTextView } from '@/components/RichTextView';
import { normalizeRich } from '@/lib/richText';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type R = Tables<'question_references'>;
const blank = { title: '', kind: 'passage', content: '' };
const BUCKET = 'question-images';
const MAX_IMG = 5 * 1024 * 1024;
const IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export default function AdminCollectionReferences() {
  const { id = '' } = useParams();
  const { toast } = useToast();
  const [collection, setCollection] = useState<Tables<'question_collections'> | null>(null);
  const [refs, setRefs] = useState<R[]>([]);
  const [questions, setQuestions] = useState<Tables<'questions'>[]>([]);
  const [form, setForm] = useState(blank);
  const [linked, setLinked] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgPath, setImgPath] = useState<string | null>(null); // existing stored image
  const [imgPreview, setImgPreview] = useState<string | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const load = async () => {
    const [c, r, q] = await Promise.all([
      supabase.from('question_collections').select('*').eq('id', id).maybeSingle(),
      fetchAdminRows((from, to) => supabase.from('question_references').select('*').eq('collection_id', id).order('created_at').order('id').range(from, to)),
      fetchAdminRows((from, to) => supabase.from('questions').select('*').eq('collection_id', id).order('position').order('created_at').order('id').range(from, to)),
    ]);
    setCollection(c.data ?? null); setRefs(r.data ?? []); setQuestions(q.data ?? []);
    const paths = (r.data ?? []).map((x) => x.image_path).filter(Boolean) as string[];
    if (paths.length) {
      const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
      setUrls(Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path as string, d.signedUrl])));
    } else setUrls({});
  };
  useEffect(() => { void load(); }, [id]);

  const reset = () => { setForm(blank); setLinked([]); setEditing(null); setImgFile(null); setImgPath(null); setImgPreview(null); };
  const pickImage = (f?: File) => {
    if (!f) return;
    if (!IMG_TYPES.includes(f.type)) return toast({ title: 'Use a PNG, JPG, WEBP or GIF image', variant: 'destructive' });
    if (f.size > MAX_IMG) return toast({ title: 'Image must be 5MB or smaller', variant: 'destructive' });
    setImgFile(f); setImgPreview(URL.createObjectURL(f));
  };
  const clearImage = () => { setImgFile(null); setImgPath(null); setImgPreview(null); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = referenceSchema.safeParse(form);
    if (!r.success) return toast({ title: r.error.issues[0]?.message ?? 'Check the reference', variant: 'destructive' });
    const payload = { title: r.data.title as string, kind: r.data.kind as string, content: normalizeRich(r.data.content as string) };
    setSaving(true);
    let refId = editing;
    if (editing) {
      const { error } = await supabase.from('question_references').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing);
      if (error) { setSaving(false); return toast({ title: 'Could not save', description: toUserMessage(error), variant: 'destructive' }); }
    } else {
      const { data, error } = await supabase.from('question_references').insert({ ...payload, collection_id: id }).select('id').single();
      if (error || !data) { setSaving(false); return toast({ title: 'Could not save', description: toUserMessage(error), variant: 'destructive' }); }
      refId = data.id;
    }
    // Image: upload new, then remove the old file if replaced or removed
    const old = editing ? refs.find((x) => x.id === editing)?.image_path ?? null : null;
    let newPath: string | null = imgPath;
    if (imgFile) {
      const ext = imgFile.name.split('.').pop()?.toLowerCase() || 'png';
      newPath = `${id}/${refId}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(newPath, imgFile, { contentType: imgFile.type });
      if (up.error) { setSaving(false); return toast({ title: 'Image upload failed', description: toUserMessage(up.error), variant: 'destructive' }); }
    }
    if (newPath !== old) {
      const { error } = await supabase.from('question_references').update({ image_path: newPath }).eq('id', refId as string);
      if (error) { setSaving(false); return toast({ title: 'Could not save image', description: toUserMessage(error), variant: 'destructive' }); }
      if (old) await supabase.storage.from(BUCKET).remove([old]);
    }
    // Sync question links: unlink those removed, link those selected
    const prev = questions.filter((q) => q.reference_id === refId).map((q) => q.id);
    const unlink = prev.filter((q) => !linked.includes(q));
    if (unlink.length) await supabase.from('questions').update({ reference_id: null }).in('id', unlink);
    if (linked.length) await supabase.from('questions').update({ reference_id: refId }).in('id', linked);
    setSaving(false);
    toast({ title: editing ? 'Reference updated' : 'Reference added' });
    reset(); void load();
  };

  const edit = (r: R) => {
    setEditing(r.id); setForm({ title: r.title, kind: r.kind, content: r.content });
    setLinked(questions.filter((q) => q.reference_id === r.id).map((q) => q.id));
    setImgFile(null); setImgPath(r.image_path); setImgPreview(r.image_path ? urls[r.image_path] ?? null : null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (r: R) => {
    if (!confirm('Delete this reference? Linked questions will be kept.')) return;
    const { error } = await supabase.from('question_references').delete().eq('id', r.id);
    if (error) return toast({ title: 'Could not delete', description: toUserMessage(error), variant: 'destructive' });
    if (r.image_path) await supabase.storage.from(BUCKET).remove([r.image_path]);
    void load();
  };

  const list = useAdminList(refs, { scope: id, search: r => [r.title, r.content], fields: [{ key: 'kind', label: 'Reference type', get: r => r.kind }] });
  return (
    <div className="space-y-6">
      <Link to="/admin/question-collections" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" />Question Collections</Link>
      <h1 className="text-2xl font-bold text-foreground">Question Reference{collection ? ` — ${collection.subject} ${collection.exam_type} ${collection.exam_year}` : ''}</h1>

      <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold text-foreground">{editing ? 'Edit reference' : 'Add reference'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="r-title">Title</Label>
            <Input id="r-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Passage 1" /></div>
          <div className="space-y-2"><Label htmlFor="r-kind">Type</Label>
            <Select value={form.kind} onValueChange={(kind) => setForm({ ...form, kind })}>
              <SelectTrigger id="r-kind"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="passage">Passage</SelectItem><SelectItem value="instruction">Instruction</SelectItem><SelectItem value="diagram">Diagram description</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent>
            </Select></div>
        </div>
        <div className="space-y-2"><Label htmlFor="r-content">Content</Label>
          <RichTextEditor id="r-content" ariaLabel="Reference content" imageFolder={id} minHeight={220} value={form.content} onChange={(content) => setForm((f) => ({ ...f, content }))} /></div>
        <div className="space-y-2">
          <Label htmlFor="r-image">Image (optional)</Label>
          {imgPreview ? (
            <div className="flex flex-wrap items-start gap-3">
              <img src={imgPreview} alt="Reference preview" className="max-h-48 rounded-md border border-border object-contain" />
              <div className="flex flex-col gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('r-image')?.click()}><ImagePlus className="mr-1 h-4 w-4" />Replace</Button>
                <Button type="button" variant="outline" size="sm" onClick={clearImage}><X className="mr-1 h-4 w-4" />Remove</Button>
              </div>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('r-image')?.click()}><ImagePlus className="mr-1 h-4 w-4" />Upload image</Button>
          )}
          <input id="r-image" type="file" accept={IMG_TYPES.join(',')} className="hidden" onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ''; }} />
          <p className="text-xs text-muted-foreground">PNG, JPG, WEBP or GIF, up to 5MB.</p>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Linked questions</p>
          {questions.length === 0 ? <p className="text-sm text-muted-foreground">No questions in this collection yet.</p> : (
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border border-border p-2">
              {questions.map((q, i) => (
                <label key={q.id} className="flex items-start gap-2 text-sm">
                  <Checkbox checked={linked.includes(q.id)} onCheckedChange={(v) => setLinked((cur) => v ? [...cur, q.id] : cur.filter((x) => x !== q.id))} />
                  <span className="text-foreground">{i + 1}. {q.body}</span>
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update reference' : 'Save reference'}</Button>
          {editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="font-semibold text-foreground">Saved references ({refs.length})</h2>
        <AdminFilterBar list={list} />
        {list.total === 0 && <p className="text-sm text-muted-foreground">No matching records.</p>}
        {list.items.map((r) => {
          const n = questions.filter((q) => q.reference_id === r.id).length;
          return (
            <div key={r.id} className="rounded-xl border border-border bg-card p-4 text-sm">
              <div className="flex justify-between gap-2">
                <p className="font-medium text-foreground">{r.title} <span className="text-xs capitalize text-muted-foreground">· {r.kind} · {n} linked question{n === 1 ? '' : 's'}</span></p>
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" aria-label="Edit reference" onClick={() => edit(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Delete reference" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <RichTextView value={r.content} className="mt-2 text-muted-foreground" />
              {r.image_path && urls[r.image_path] && <img src={urls[r.image_path]} alt={r.title} className="mt-3 max-h-64 rounded-md border border-border object-contain" />}
            </div>
          );
        })}
        <AdminPagination list={list} />
      </section>
    </div>
  );
}
