import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import QuestionCollections from '@/components/QuestionCollections';

type P = Tables<'exam_products'>;
type F = Tables<'exam_files'>;
const blank = { name: '', kind: 'pdf_bundle', category: '', session: '', description: '', price: '', duration_months: '12' };

export default function AdminExamProducts() {
  const { toast } = useToast();
  const [products, setProducts] = useState<P[]>([]);
  const [files, setFiles] = useState<F[]>([]);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [fileFor, setFileFor] = useState<string | null>(null);
  const [meta, setMeta] = useState({ title: '', exam_body: '', year: '', subject: '', paper: '', source_note: '' });
  const pick = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const [p, f] = await Promise.all([
      supabase.from('exam_products').select('*').order('sort_order'),
      supabase.from('exam_files').select('*').order('created_at'),
    ]);
    setProducts(p.data ?? []); setFiles(f.data ?? []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    const price = Number(form.price);
    if (!form.name.trim() || !Number.isFinite(price) || price < 0) return toast({ title: 'Enter a name and a valid price', variant: 'destructive' });
    const row = {
      name: form.name.trim(), kind: form.kind, category: form.category || null, session: form.session || null,
      description: form.description || null, price: Math.round(price),
      duration_months: form.kind === 'cbt_subscription' ? Number(form.duration_months) || 12 : null,
    };
    const { error } = editId ? await supabase.from('exam_products').update({ ...row, updated_at: new Date().toISOString() }).eq('id', editId)
      : await supabase.from('exam_products').insert({ ...row, sort_order: products.length + 1 });
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: editId ? 'Product updated' : 'Product added' });
    setForm(blank); setEditId(null); load();
  };
  const toggle = async (p: P) => { await supabase.from('exam_products').update({ active: !p.active }).eq('id', p.id); load(); };

  const upload = async (file: globalThis.File) => {
    if (!fileFor) return;
    if (file.type !== 'application/pdf') return toast({ title: 'PDF files only', variant: 'destructive' });
    if (file.size > 20 * 1024 * 1024) return toast({ title: 'Maximum 20MB', variant: 'destructive' });
    if (!meta.title.trim()) return toast({ title: 'Enter a title first', variant: 'destructive' });
    setUploading(true);
    const path = `${fileFor}/${Date.now()}.pdf`;
    const up = await supabase.storage.from('exam-files').upload(path, file, { contentType: 'application/pdf' });
    if (up.error) { setUploading(false); return toast({ title: 'Upload failed', description: toUserMessage(up.error), variant: 'destructive' }); }
    const { error } = await supabase.from('exam_files').insert({ product_id: fileFor, file_path: path, ...meta, title: meta.title.trim() });
    setUploading(false);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'File uploaded as Draft', description: 'Verify and publish it when it is cleared for distribution.' });
    setMeta({ title: '', exam_body: '', year: '', subject: '', paper: '', source_note: '' }); load();
  };
  const setStatus = async (f: F, status: string) => { await supabase.from('exam_files').update({ status }).eq('id', f.id); load(); };
  const preview = async (f: F) => {
    const w = window.open('', '_blank');
    const { data } = await supabase.storage.from('exam-files').download(f.file_path);
    if (data && w) w.location.href = URL.createObjectURL(data); else w?.close();
  };

  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Exam Prep Products</h1>
        <p className="text-sm text-muted-foreground">Add bundles and years, change prices, and upload PDF papers. Only Published papers reach students.</p>
      </div>
      <QuestionCollections />
      <div className="grid gap-2 rounded-lg border border-border bg-card p-4 md:grid-cols-2">
        <Input placeholder="Product name, e.g. 2027 JAMB, WAEC & NECO PDF Bundle" value={form.name} onChange={set('name')} />
        <select value={form.kind} onChange={set('kind')} className="rounded-md border border-input bg-background px-3 text-sm">
          <option value="pdf_bundle">PDF bundle</option><option value="cbt_subscription">CBT subscription</option>
        </select>
        <Input placeholder="Category, e.g. JAMB / WAEC / NECO" value={form.category} onChange={set('category')} />
        <Input placeholder="Year / session, e.g. 2027" value={form.session} onChange={set('session')} />
        <Input placeholder="Price (₦)" inputMode="numeric" value={form.price} onChange={set('price')} />
        {form.kind === 'cbt_subscription' && <Input placeholder="Duration (months)" value={form.duration_months} onChange={set('duration_months')} />}
        <Textarea className="md:col-span-2" rows={2} placeholder="Description shown to students" value={form.description} onChange={set('description')} />
        <div className="flex gap-2 md:col-span-2">
          <Button size="sm" onClick={save}>{editId ? 'Save changes' : 'Add product'}</Button>
          {editId && <Button size="sm" variant="outline" onClick={() => { setEditId(null); setForm(blank); }}>Cancel</Button>}
        </div>
      </div>

      {products.map((p) => {
        const pf = files.filter((f) => f.product_id === p.id);
        return (
          <div key={p.id} className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-foreground">{p.name} {!p.active && <span className="text-xs text-muted-foreground">(hidden)</span>}</p>
                <p className="text-xs text-muted-foreground">{p.kind === 'cbt_subscription' ? `CBT · ${p.duration_months ?? 12} months` : 'PDF bundle'} · {formatNaira(p.price)}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEditId(p.id); setForm({ name: p.name, kind: p.kind, category: p.category ?? '', session: p.session ?? '', description: p.description ?? '', price: String(p.price), duration_months: String(p.duration_months ?? 12) }); window.scrollTo({ top: 0 }); }}>Edit</Button>
                <Button size="sm" variant="outline" onClick={() => toggle(p)}>{p.active ? 'Hide' : 'Show'}</Button>
                {p.kind === 'pdf_bundle' && <Button size="sm" variant={fileFor === p.id ? 'default' : 'outline'} onClick={() => setFileFor(fileFor === p.id ? null : p.id)}>Add PDF</Button>}
              </div>
            </div>
            {fileFor === p.id && (
              <div className="grid gap-2 rounded-lg bg-muted p-3 md:grid-cols-3">
                {(['title', 'exam_body', 'year', 'subject', 'paper', 'source_note'] as const).map((k) => (
                  <Input key={k} placeholder={{ title: 'Title *', exam_body: 'Exam body', year: 'Year', subject: 'Subject', paper: 'Paper', source_note: 'Source / permission' }[k]} value={meta[k]} onChange={(e) => setMeta({ ...meta, [k]: e.target.value })} />
                ))}
                <input ref={pick} type="file" accept="application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
                <Button size="sm" disabled={uploading} onClick={() => pick.current?.click()}>{uploading ? 'Uploading…' : 'Choose PDF & upload'}</Button>
              </div>
            )}
            {pf.length > 0 && (
              <div className="space-y-1">
                {pf.map((f) => (
                  <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-border px-3 py-2 text-xs">
                    <span><b>{f.title}</b> · {[f.exam_body, f.year, f.subject, f.paper].filter(Boolean).join(' · ')} · <i>{f.status}</i></span>
                    <span className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7" onClick={() => preview(f)}>Preview</Button>
                      {f.status === 'draft' && <Button size="sm" variant="ghost" className="h-7" onClick={() => setStatus(f, 'verified')}>Mark verified</Button>}
                      {f.status === 'verified' && <Button size="sm" variant="ghost" className="h-7" onClick={() => setStatus(f, 'published')}>Publish</Button>}
                      {f.status === 'published' && <Button size="sm" variant="ghost" className="h-7" onClick={() => setStatus(f, 'archived')}>Unpublish</Button>}
                      {f.status === 'archived' && <Button size="sm" variant="ghost" className="h-7" onClick={() => setStatus(f, 'published')}>Republish</Button>}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
